using KingCommerce.API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace KingCommerce.API.Migrations
{
    [DbContext(typeof(ApplicationDbContext))]
    [Migration("20260526094500_AddAdvancedVoucherPromotions")]
    public partial class AddAdvancedVoucherPromotions : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PromotionMode",
                table: "Vouchers",
                type: "varchar(40)",
                maxLength: 40,
                nullable: false,
                defaultValue: "discount")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "ComboProductIds",
                table: "Vouchers",
                type: "longtext",
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<decimal>(
                name: "ComboPrice",
                table: "Vouchers",
                type: "decimal(18,2)",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "BuyQuantity",
                table: "Vouchers",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "GetQuantity",
                table: "Vouchers",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "GiftProductIds",
                table: "Vouchers",
                type: "longtext",
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "PromotionMode", table: "Vouchers");
            migrationBuilder.DropColumn(name: "ComboProductIds", table: "Vouchers");
            migrationBuilder.DropColumn(name: "ComboPrice", table: "Vouchers");
            migrationBuilder.DropColumn(name: "BuyQuantity", table: "Vouchers");
            migrationBuilder.DropColumn(name: "GetQuantity", table: "Vouchers");
            migrationBuilder.DropColumn(name: "GiftProductIds", table: "Vouchers");
        }
    }
}
