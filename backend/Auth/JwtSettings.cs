namespace backend.Auth;

public sealed class JwtSettings
{
    public string SigningKey { get; set; } = "";

    public string Issuer { get; set; } = "MiniDistributionERP";

    public string Audience { get; set; } = "MiniDistributionERP";

    public int ExpiryMinutes { get; set; } = 30;
}
