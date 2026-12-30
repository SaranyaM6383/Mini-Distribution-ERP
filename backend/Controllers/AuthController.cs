using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using backend.Auth;
using backend.Data;
using backend.DTOs;
using backend.Models;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace backend.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    public const string AuthCookieName = "MiniERP.Auth";

    private readonly AppDbContext _context;
    private readonly IPasswordHasher<AdminUser> _passwordHasher;
    private readonly IAntiforgery _antiforgery;
    private readonly JwtSettings _jwtSettings;
    private readonly IHostEnvironment _environment;

    public AuthController(
        AppDbContext context,
        IPasswordHasher<AdminUser> passwordHasher,
        IAntiforgery antiforgery,
        JwtSettings jwtSettings,
        IHostEnvironment environment)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _antiforgery = antiforgery;
        _jwtSettings = jwtSettings;
        _environment = environment;
    }

    [AllowAnonymous]
    [HttpGet("csrf")]
    public IActionResult GetCsrfToken()
    {
        var tokens = _antiforgery.GetAndStoreTokens(HttpContext);
        return Ok(new CsrfTokenResponse(tokens.RequestToken!));
    }

    [AllowAnonymous]
    [HttpPost("login")]
    [EnableRateLimiting("admin-login")]
    public async Task<IActionResult> Login(
        LoginRequest request,
        CancellationToken cancellationToken)
    {
        var normalizedEmail = request.Email.Trim().ToUpperInvariant();
        var user = await _context.AdminUsers.SingleOrDefaultAsync(
            candidate => candidate.NormalizedEmail == normalizedEmail,
            cancellationToken);

        if (user is null)
            return Unauthorized(new { message = "Email or password is incorrect." });

        var verification = _passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            request.Password);
        if (verification == PasswordVerificationResult.Failed)
            return Unauthorized(new { message = "Email or password is incorrect." });

        if (verification == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);
            await _context.SaveChangesAsync(cancellationToken);
        }

        var issuedAt = DateTime.UtcNow;
        var expiresAt = issuedAt.AddMinutes(_jwtSettings.ExpiryMinutes);
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email),
            new Claim("role", user.Role),
            new Claim(
                "session_exp",
                new DateTimeOffset(expiresAt).ToUnixTimeSeconds()
                    .ToString(CultureInfo.InvariantCulture))
        };
        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwtSettings.SigningKey)),
            SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: _jwtSettings.Issuer,
            audience: _jwtSettings.Audience,
            claims: claims,
            notBefore: issuedAt,
            expires: expiresAt,
            signingCredentials: credentials);

        Response.Cookies.Append(
            AuthCookieName,
            new JwtSecurityTokenHandler().WriteToken(token),
            new CookieOptions
            {
                HttpOnly = true,
                Secure = !_environment.IsDevelopment() || Request.IsHttps,
                SameSite = SameSiteMode.Lax,
                Expires = expiresAt,
                IsEssential = true,
                Path = "/"
            });

        return Ok(new AuthUserResponse(user.Email, user.Role, expiresAt));
    }

    [Authorize(Roles = "Admin")]
    [HttpGet("me")]
    public IActionResult GetCurrentUser()
    {
        var email = User.FindFirstValue(JwtRegisteredClaimNames.Email);
        var role = User.FindFirstValue("role");
        var expiry = User.FindFirstValue("session_exp");
        if (string.IsNullOrWhiteSpace(email) ||
            string.IsNullOrWhiteSpace(role) ||
            !long.TryParse(expiry, out var expirySeconds))
        {
            return Unauthorized(new { message = "The authentication session is invalid." });
        }

        return Ok(new AuthUserResponse(
            email,
            role,
            DateTimeOffset.FromUnixTimeSeconds(expirySeconds)));
    }

    [Authorize(Roles = "Admin")]
    [HttpPost("logout")]
    public IActionResult Logout()
    {
        Response.Cookies.Delete(
            AuthCookieName,
            new CookieOptions
            {
                HttpOnly = true,
                Secure = !_environment.IsDevelopment() || Request.IsHttps,
                SameSite = SameSiteMode.Lax,
                Path = "/"
            });

        return NoContent();
    }
}
