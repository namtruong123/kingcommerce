using KingCommerce.API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace KingCommerce.API.Migrations
{
    [DbContext(typeof(ApplicationDbContext))]
    [Migration("20260604172000_AddOrderCheckoutMetadata")]
    public partial class AddOrderCheckoutMetadata : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "OrderSource",
                table: "Orders",
                type: "varchar(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "web")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "OrderIntent",
                table: "Orders",
                type: "varchar(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "checkout")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "CheckoutSessionId",
                table: "Orders",
                type: "varchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_Orders_OrderSource",
                table: "Orders",
                column: "OrderSource");

            migrationBuilder.CreateIndex(
                name: "IX_Orders_OrderIntent",
                table: "Orders",
                column: "OrderIntent");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(name: "IX_Orders_OrderSource", table: "Orders");
            migrationBuilder.DropIndex(name: "IX_Orders_OrderIntent", table: "Orders");
            migrationBuilder.DropColumn(name: "OrderSource", table: "Orders");
            migrationBuilder.DropColumn(name: "OrderIntent", table: "Orders");
            migrationBuilder.DropColumn(name: "CheckoutSessionId", table: "Orders");
        }
    }
}
