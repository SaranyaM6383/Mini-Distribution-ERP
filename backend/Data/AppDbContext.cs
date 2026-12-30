using Microsoft.EntityFrameworkCore;
using backend.Models;

namespace backend.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(
        DbContextOptions<AppDbContext> options
    ) : base(options)
    {
    }

    public DbSet<Product> Products { get; set; }

    public DbSet<Customer> Customers { get; set; }

    public DbSet<Supplier> Suppliers { get; set; }

    public DbSet<Purchase> Purchases { get; set; }

    public DbSet<PurchaseItem> PurchaseItems { get; set; }

    public DbSet<Sale> Sales { get; set; }

    public DbSet<SaleItem> SaleItems { get; set; }

    public DbSet<Collection> Collections { get; set; }
    public DbSet<Category> Categories { get; set; }

    public DbSet<AdminUser> AdminUsers { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<AdminUser>(entity =>
        {
            entity.HasIndex(user => user.NormalizedEmail).IsUnique();
            entity.Property(user => user.Email).HasMaxLength(254);
            entity.Property(user => user.NormalizedEmail).HasMaxLength(254);
            entity.Property(user => user.PasswordHash).HasColumnType("text");
            entity.Property(user => user.Role).HasMaxLength(32);
        });

        modelBuilder.Entity<Purchase>(entity =>
        {
            entity.HasOne<Supplier>()
                .WithMany()
                .HasForeignKey(purchase => purchase.SupplierId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasMany(purchase => purchase.Items)
                .WithOne()
                .HasForeignKey(item => item.PurchaseId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(purchase => purchase.IdempotencyKey).IsUnique();
            entity.HasIndex(purchase => purchase.InvoiceNumber).IsUnique();
            entity.HasIndex(purchase => new
            {
                purchase.SupplierId,
                purchase.PurchaseDate
            });
            entity.Property(purchase => purchase.IdempotencyKey).HasMaxLength(100);
            entity.Property(purchase => purchase.InvoiceNumber).HasMaxLength(80);
        });

        modelBuilder.Entity<Sale>(entity =>
        {
            entity.HasOne<Customer>()
                .WithMany()
                .HasForeignKey(sale => sale.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasMany(sale => sale.Items)
                .WithOne()
                .HasForeignKey(item => item.SaleId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(sale => sale.IdempotencyKey).IsUnique();
            entity.HasIndex(sale => sale.InvoiceNumber).IsUnique();
            entity.HasIndex(sale => new { sale.CustomerId, sale.SaleDate });
            entity.Property(sale => sale.IdempotencyKey).HasMaxLength(100);
            entity.Property(sale => sale.InvoiceNumber).HasMaxLength(80);
        });

        modelBuilder.Entity<PurchaseItem>()
            .HasOne<Product>()
            .WithMany()
            .HasForeignKey(item => item.ProductId)
            .OnDelete(DeleteBehavior.Restrict);
        modelBuilder.Entity<SaleItem>()
            .HasOne<Product>()
            .WithMany()
            .HasForeignKey(item => item.ProductId)
            .OnDelete(DeleteBehavior.Restrict);

    }
}