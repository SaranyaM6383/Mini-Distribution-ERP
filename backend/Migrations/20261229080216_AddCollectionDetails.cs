using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backend.Migrations;

/// <inheritdoc />
public partial class _20261229080216_AddCollectionDetails : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "IdempotencyKey",
            table: "Collections",
            type: "character varying(100)",
            maxLength: 100,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "Notes",
            table: "Collections",
            type: "text",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "PaymentMode",
            table: "Collections",
            type: "character varying(50)",
            maxLength: 50,
            nullable: false,
            defaultValue: "");

        migrationBuilder.CreateIndex(
            name: "IX_Collections_CustomerId",
            table: "Collections",
            column: "CustomerId");

        migrationBuilder.CreateIndex(
            name: "IX_Collections_IdempotencyKey",
            table: "Collections",
            column: "IdempotencyKey",
            unique: true);

        migrationBuilder.AddForeignKey(
            name: "FK_Collections_Customers_CustomerId",
            table: "Collections",
            column: "CustomerId",
            principalTable: "Customers",
            principalColumn: "Id",
            onDelete: ReferentialAction.Restrict);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "FK_Collections_Customers_CustomerId",
            table: "Collections");

        migrationBuilder.DropIndex(
            name: "IX_Collections_CustomerId",
            table: "Collections");

        migrationBuilder.DropIndex(
            name: "IX_Collections_IdempotencyKey",
            table: "Collections");

        migrationBuilder.DropColumn(
            name: "IdempotencyKey",
            table: "Collections");

        migrationBuilder.DropColumn(
            name: "Notes",
            table: "Collections");

        migrationBuilder.DropColumn(
            name: "PaymentMode",
            table: "Collections");
    }
}
