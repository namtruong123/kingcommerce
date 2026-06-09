using KingCommerce.API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace KingCommerce.API.Migrations
{
    [DbContext(typeof(ApplicationDbContext))]
    [Migration("20260518110000_ExtendCheckoutInvoiceAndWard")]
    public partial class ExtendCheckoutInvoiceAndWard : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Ward",
                table: "Orders",
                type: "longtext",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "InvoiceAddress",
                table: "Orders",
                type: "longtext",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "InvoiceEmail",
                table: "Orders",
                type: "longtext",
                nullable: false,
                defaultValue: "");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "Ward", table: "Orders");
            migrationBuilder.DropColumn(name: "InvoiceAddress", table: "Orders");
            migrationBuilder.DropColumn(name: "InvoiceEmail", table: "Orders");
        }
    }
}
