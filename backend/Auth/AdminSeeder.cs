using System.ComponentModel.DataAnnotations;
using backend.Data;
using backend.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace backend.Auth;

public static class AdminSeeder
{
    public static async Task SeedDevelopmentAdminAsync(
        IServiceProvider services,
        IConfiguration configuration,
        ILogger logger,
        CancellationToken cancellationToken = default)
    {
        var email = configuration["Admin:Email"];
        var password = configuration["Admin:Password"];
        if (string.IsNullOrWhiteSpace(email) && string.IsNullOrWhiteSpace(password))
            return;

        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            throw new InvalidOperationException(
                "Configure both Admin:Email and Admin:Password to seed the development administrator.");
        }

        email = email.Trim();
        if (!new EmailAddressAttribute().IsValid(email) || email.Length > 254)
            throw new InvalidOperationException("Admin:Email must be a valid email address.");

        if (password.Length < 12 || password.Length > 256)
        {
            throw new InvalidOperationException(
                "Admin:Password must be between 12 and 256 characters.");
        }

        await using var scope = services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        if (await context.AdminUsers.AnyAsync(cancellationToken))
        {
            logger.LogInformation(
                "Development admin seeding skipped because an admin account already exists.");
            return;
        }

        var user = new AdminUser
        {
            Id = Guid.NewGuid(),
            Email = email,
            NormalizedEmail = email.ToUpperInvariant(),
            Role = "Admin",
            CreatedAtUtc = DateTime.UtcNow
        };
        var passwordHasher = scope.ServiceProvider
            .GetRequiredService<IPasswordHasher<AdminUser>>();
        user.PasswordHash = passwordHasher.HashPassword(user, password);

        context.AdminUsers.Add(user);
        await context.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Development administrator created from local configuration.");
    }
}
