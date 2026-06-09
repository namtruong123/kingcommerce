using KingCommerce.API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace KingCommerce.API.Migrations
{
    [DbContext(typeof(ApplicationDbContext))]
    [Migration("20260519093000_AddOrderItemProductCode")]
    public partial class AddOrderItemProductCode : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ProductCode",
                table: "OrderItems",
                type: "longtext",
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.Sql(
                @"UPDATE `OrderItems` oi
                  INNER JOIN `Products` p ON p.`Id` = oi.`ProductId`
                  SET oi.`ProductCode` = p.`ProductCode`
                  WHERE oi.`ProductCode` = '' OR oi.`ProductCode` IS NULL;");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ProductCode",
                table: "OrderItems");
        }
    }
}
