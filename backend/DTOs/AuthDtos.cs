using System.ComponentModel.DataAnnotations;

namespace backend.DTOs;

public sealed class LoginRequest
{
    [Required]
    [EmailAddress]
    [MaxLength(254)]
    public string Email { get; set; } = "";

    [Required]
    [MinLength(1)]
    [MaxLength(256)]
    public string Password { get; set; } = "";
}

public sealed record AuthUserResponse(
    string Email,
    string Role,
    DateTimeOffset ExpiresAtUtc);

public sealed record CsrfTokenResponse(string RequestToken);
