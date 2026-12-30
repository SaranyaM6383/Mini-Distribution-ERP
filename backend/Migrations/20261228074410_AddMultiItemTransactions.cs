using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace backend.Migrations;

/// <inheritdoc />
public partial class _20261228074410_AddMultiItemTransactions : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterColumn<decimal>(
            name: "UnitPrice",
            table: "Sales",
            type: "numeric",
            nullable: true,
            oldClrType: typeof(decimal),
            oldType: "numeric");

        migrationBuilder.AlterColumn<decimal>(
            name: "TotalAmount",
            table: "Sales",
            type: "numeric",
            nullable: true,
            oldClrType: typeof(decimal),
            oldType: "numeric");

        migrationBuilder.AlterColumn<int>(
            name: "Quantity",
            table: "Sales",
            type: "integer",
            nullable: true,
            oldClrType: typeof(int),
            oldType: "integer");

        migrationBuilder.AlterColumn<int>(
            name: "ProductId",
            table: "Sales",
            type: "integer",
            nullable: true,
            oldClrType: typeof(int),
            oldType: "integer");

        migrationBuilder.AddColumn<decimal>(
            name: "BalanceAmount",
            table: "Sales",
            type: "numeric",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "CreatedAt",
            table: "Sales",
            type: "timestamp with time zone",
            nullable: false,
            defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

        migrationBuilder.AddColumn<decimal>(
            name: "GrandTotal",
            table: "Sales",
            type: "numeric",
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.AddColumn<string>(
            name: "IdempotencyKey",
            table: "Sales",
            type: "character varying(100)",
            maxLength: 100,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "InvoiceNumber",
            table: "Sales",
            type: "character varying(80)",
            maxLength: 80,
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "Notes",
            table: "Sales",
            type: "text",
            nullable: true);

        migrationBuilder.AddColumn<decimal>(
            name: "PaidAmount",
            table: "Sales",
            type: "numeric",
            nullable: true);

        migrationBuilder.AddColumn<decimal>(
            name: "SubTotal",
            table: "Sales",
            type: "numeric",
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.AddColumn<decimal>(
            name: "TotalTax",
            table: "Sales",
            type: "numeric",
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.AlterColumn<decimal>(
            name: "UnitPrice",
            table: "Purchases",
            type: "numeric",
            nullable: true,
            oldClrType: typeof(decimal),
            oldType: "numeric");

        migrationBuilder.AlterColumn<decimal>(
            name: "TotalAmount",
            table: "Purchases",
            type: "numeric",
            nullable: true,
            oldClrType: typeof(decimal),
            oldType: "numeric");

        migrationBuilder.AlterColumn<int>(
            name: "Quantity",
            table: "Purchases",
            type: "integer",
            nullable: true,
            oldClrType: typeof(int),
            oldType: "integer");

        migrationBuilder.AlterColumn<int>(
            name: "ProductId",
            table: "Purchases",
            type: "integer",
            nullable: true,
            oldClrType: typeof(int),
            oldType: "integer");

        migrationBuilder.AddColumn<DateTime>(
            name: "CreatedAt",
            table: "Purchases",
            type: "timestamp with time zone",
            nullable: false,
            defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

        migrationBuilder.AddColumn<decimal>(
            name: "GrandTotal",
            table: "Purchases",
            type: "numeric",
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.AddColumn<string>(
            name: "IdempotencyKey",
            table: "Purchases",
            type: "character varying(100)",
            maxLength: 100,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "InvoiceNumber",
            table: "Purchases",
            type: "character varying(80)",
            maxLength: 80,
            nullable: false,
            defaultValue: "");

        migrationBuilder.AddColumn<string>(
            name: "Notes",
            table: "Purchases",
            type: "text",
            nullable: true);

        migrationBuilder.AddColumn<decimal>(
            name: "SubTotal",
            table: "Purchases",
            type: "numeric",
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.AddColumn<decimal>(
            name: "TotalTax",
            table: "Purchases",
            type: "numeric",
            nullable: false,
            defaultValue: 0m);

        migrationBuilder.CreateTable(
            name: "PurchaseItems",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                PurchaseId = table.Column<int>(type: "integer", nullable: false),
                ProductId = table.Column<int>(type: "integer", nullable: false),
                Quantity = table.Column<int>(type: "integer", nullable: false),
                UnitPrice = table.Column<decimal>(type: "numeric", nullable: false),
                TaxPercentage = table.Column<decimal>(type: "numeric", nullable: false),
                TaxAmount = table.Column<decimal>(type: "numeric", nullable: false),
                TotalAmount = table.Column<decimal>(type: "numeric", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_PurchaseItems", x => x.Id);
                table.ForeignKey(
                    name: "FK_PurchaseItems_Products_ProductId",
                    column: x => x.ProductId,
                    principalTable: "Products",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_PurchaseItems_Purchases_PurchaseId",
                    column: x => x.PurchaseId,
                    principalTable: "Purchases",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "SaleItems",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                SaleId = table.Column<int>(type: "integer", nullable: false),
                ProductId = table.Column<int>(type: "integer", nullable: false),
                Quantity = table.Column<int>(type: "integer", nullable: false),
                UnitPrice = table.Column<decimal>(type: "numeric", nullable: false),
                TaxPercentage = table.Column<decimal>(type: "numeric", nullable: false),
                TaxAmount = table.Column<decimal>(type: "numeric", nullable: false),
                TotalAmount = table.Column<decimal>(type: "numeric", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_SaleItems", x => x.Id);
                table.ForeignKey(
                    name: "FK_SaleItems_Products_ProductId",
                    column: x => x.ProductId,
                    principalTable: "Products",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_SaleItems_Sales_SaleId",
                    column: x => x.SaleId,
                    principalTable: "Sales",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Sales_CustomerId_SaleDate",
            table: "Sales",
            columns: new[] { "CustomerId", "SaleDate" });

        migrationBuilder.CreateIndex(
            name: "IX_Sales_IdempotencyKey",
            table: "Sales",
            column: "IdempotencyKey",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Sales_InvoiceNumber",
            table: "Sales",
            column: "InvoiceNumber",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Purchases_IdempotencyKey",
            table: "Purchases",
            column: "IdempotencyKey",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Purchases_InvoiceNumber",
            table: "Purchases",
            column: "InvoiceNumber",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Purchases_SupplierId_PurchaseDate",
            table: "Purchases",
            columns: new[] { "SupplierId", "PurchaseDate" });

        migrationBuilder.CreateIndex(
            name: "IX_PurchaseItems_ProductId",
            table: "PurchaseItems",
            column: "ProductId");

        migrationBuilder.CreateIndex(
            name: "IX_PurchaseItems_PurchaseId",
            table: "PurchaseItems",
            column: "PurchaseId");

        migrationBuilder.CreateIndex(
            name: "IX_SaleItems_ProductId",
            table: "SaleItems",
            column: "ProductId");

        migrationBuilder.CreateIndex(
            name: "IX_SaleItems_SaleId",
            table: "SaleItems",
            column: "SaleId");

        migrationBuilder.AddForeignKey(
            name: "FK_Purchases_Suppliers_SupplierId",
            table: "Purchases",
            column: "SupplierId",
            principalTable: "Suppliers",
            principalColumn: "Id",
            onDelete: ReferentialAction.Restrict);

        migrationBuilder.AddForeignKey(
            name: "FK_Sales_Customers_CustomerId",
            table: "Sales",
            column: "CustomerId",
            principalTable: "Customers",
            principalColumn: "Id",
            onDelete: ReferentialAction.Restrict);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "FK_Purchases_Suppliers_SupplierId",
            table: "Purchases");

        migrationBuilder.DropForeignKey(
            name: "FK_Sales_Customers_CustomerId",
            table: "Sales");

        migrationBuilder.DropTable(
            name: "PurchaseItems");

        migrationBuilder.DropTable(
            name: "SaleItems");

        migrationBuilder.DropIndex(
            name: "IX_Sales_CustomerId_SaleDate",
            table: "Sales");

        migrationBuilder.DropIndex(
            name: "IX_Sales_IdempotencyKey",
            table: "Sales");

        migrationBuilder.DropIndex(
            name: "IX_Sales_InvoiceNumber",
            table: "Sales");

        migrationBuilder.DropIndex(
            name: "IX_Purchases_IdempotencyKey",
            table: "Purchases");

        migrationBuilder.DropIndex(
            name: "IX_Purchases_InvoiceNumber",
            table: "Purchases");

        migrationBuilder.DropIndex(
            name: "IX_Purchases_SupplierId_PurchaseDate",
            table: "Purchases");

        migrationBuilder.DropColumn(
            name: "BalanceAmount",
            table: "Sales");

        migrationBuilder.DropColumn(
            name: "CreatedAt",
            table: "Sales");

        migrationBuilder.DropColumn(
            name: "GrandTotal",
            table: "Sales");

        migrationBuilder.DropColumn(
            name: "IdempotencyKey",
            table: "Sales");

        migrationBuilder.DropColumn(
            name: "InvoiceNumber",
            table: "Sales");

        migrationBuilder.DropColumn(
            name: "Notes",
            table: "Sales");

        migrationBuilder.DropColumn(
            name: "PaidAmount",
            table: "Sales");

        migrationBuilder.DropColumn(
            name: "SubTotal",
            table: "Sales");

        migrationBuilder.DropColumn(
            name: "TotalTax",
            table: "Sales");

        migrationBuilder.DropColumn(
            name: "CreatedAt",
            table: "Purchases");

        migrationBuilder.DropColumn(
            name: "GrandTotal",
            table: "Purchases");

        migrationBuilder.DropColumn(
            name: "IdempotencyKey",
            table: "Purchases");

        migrationBuilder.DropColumn(
            name: "InvoiceNumber",
            table: "Purchases");

        migrationBuilder.DropColumn(
            name: "Notes",
            table: "Purchases");

        migrationBuilder.DropColumn(
            name: "SubTotal",
            table: "Purchases");

        migrationBuilder.DropColumn(
            name: "TotalTax",
            table: "Purchases");

        migrationBuilder.AlterColumn<decimal>(
            name: "UnitPrice",
            table: "Sales",
            type: "numeric",
            nullable: false,
            defaultValue: 0m,
            oldClrType: typeof(decimal),
            oldType: "numeric",
            oldNullable: true);

        migrationBuilder.AlterColumn<decimal>(
            name: "TotalAmount",
            table: "Sales",
            type: "numeric",
            nullable: false,
            defaultValue: 0m,
            oldClrType: typeof(decimal),
            oldType: "numeric",
            oldNullable: true);

        migrationBuilder.AlterColumn<int>(
            name: "Quantity",
            table: "Sales",
            type: "integer",
            nullable: false,
            defaultValue: 0,
            oldClrType: typeof(int),
            oldType: "integer",
            oldNullable: true);

        migrationBuilder.AlterColumn<int>(
            name: "ProductId",
            table: "Sales",
            type: "integer",
            nullable: false,
            defaultValue: 0,
            oldClrType: typeof(int),
            oldType: "integer",
            oldNullable: true);

        migrationBuilder.AlterColumn<decimal>(
            name: "UnitPrice",
            table: "Purchases",
            type: "numeric",
            nullable: false,
            defaultValue: 0m,
            oldClrType: typeof(decimal),
            oldType: "numeric",
            oldNullable: true);

        migrationBuilder.AlterColumn<decimal>(
            name: "TotalAmount",
            table: "Purchases",
            type: "numeric",
            nullable: false,
            defaultValue: 0m,
            oldClrType: typeof(decimal),
            oldType: "numeric",
            oldNullable: true);

        migrationBuilder.AlterColumn<int>(
            name: "Quantity",
            table: "Purchases",
            type: "integer",
            nullable: false,
            defaultValue: 0,
            oldClrType: typeof(int),
            oldType: "integer",
            oldNullable: true);

        migrationBuilder.AlterColumn<int>(
            name: "ProductId",
            table: "Purchases",
            type: "integer",
            nullable: false,
            defaultValue: 0,
            oldClrType: typeof(int),
            oldType: "integer",
            oldNullable: true);
    }
}

