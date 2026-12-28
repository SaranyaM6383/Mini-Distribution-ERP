namespace backend.Models;

public class Product
{
    public int Id { get; set; }

    public string Name { get; set; } = "";

    public string Category { get; set; } = "";

    public decimal PurchasePrice { get; set; }

    public decimal SellingPrice { get; set; }

    public int Stock { get; set; }

    public bool IsActive { get; set; } = true;
}