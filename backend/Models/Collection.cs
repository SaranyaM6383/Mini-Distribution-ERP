namespace backend.Models;

public class Collection
{
    public int Id { get; set; }

    public int CustomerId { get; set; }

    public decimal Amount { get; set; }

    public DateTime CollectionDate { get; set; } = DateTime.UtcNow;
}