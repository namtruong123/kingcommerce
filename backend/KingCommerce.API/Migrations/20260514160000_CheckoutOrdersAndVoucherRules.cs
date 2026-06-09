using KingCommerce.API.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace KingCommerce.API.Migrations
{
    [DbContext(typeof(ApplicationDbContext))]
    [Migration("20260514160000_CheckoutOrdersAndVoucherRules")]
    public partial class CheckoutOrdersAndVoucherRules : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<Guid>(
                name: "UserId",
                table: "Orders",
                type: "char(36)",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "char(36)")
                .Annotation("MySql:CharSet", "ascii")
                .OldAnnotation("MySql:CharSet", "ascii");

            migrationBuilder.AlterColumn<Guid>(
                name: "AddressId",
                table: "Orders",
                type: "char(36)",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "char(36)")
                .Annotation("MySql:CharSet", "ascii")
                .OldAnnotation("MySql:CharSet", "ascii");

            migrationBuilder.AddColumn<string>(name: "CustomerName", table: "Orders", type: "varchar(200)", maxLength: 200, nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");
            migrationBuilder.AddColumn<string>(name: "CustomerPhone", table: "Orders", type: "varchar(50)", maxLength: 50, nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");
            migrationBuilder.AddColumn<string>(name: "CustomerEmail", table: "Orders", type: "varchar(200)", maxLength: 200, nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");
            migrationBuilder.AddColumn<string>(name: "CompanyName", table: "Orders", type: "varchar(200)", maxLength: 200, nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");
            migrationBuilder.AddColumn<string>(name: "ShippingAddress", table: "Orders", type: "longtext", nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");
            migrationBuilder.AddColumn<string>(name: "Province", table: "Orders", type: "varchar(120)", maxLength: 120, nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");
            migrationBuilder.AddColumn<string>(name: "District", table: "Orders", type: "varchar(120)", maxLength: 120, nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");
            migrationBuilder.AddColumn<string>(name: "PaymentMethod", table: "Orders", type: "varchar(50)", maxLength: 50, nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");
            migrationBuilder.AddColumn<string>(name: "ShippingMethod", table: "Orders", type: "varchar(50)", maxLength: 50, nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");
            migrationBuilder.AddColumn<bool>(name: "NeedInvoice", table: "Orders", type: "tinyint(1)", nullable: false, defaultValue: false);
            migrationBuilder.AddColumn<string>(name: "TaxCode", table: "Orders", type: "varchar(80)", maxLength: 80, nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");
            migrationBuilder.AddColumn<string>(name: "VoucherCode", table: "Orders", type: "varchar(80)", maxLength: 80, nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");
            migrationBuilder.AddColumn<string>(name: "CustomerNote", table: "Orders", type: "longtext", nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(name: "ApplicableCategoryIds", table: "Vouchers", type: "longtext", nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");
            migrationBuilder.AddColumn<string>(name: "ApplicableProductIds", table: "Vouchers", type: "longtext", nullable: false, defaultValue: "").Annotation("MySql:CharSet", "utf8mb4");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "CustomerName", table: "Orders");
            migrationBuilder.DropColumn(name: "CustomerPhone", table: "Orders");
            migrationBuilder.DropColumn(name: "CustomerEmail", table: "Orders");
            migrationBuilder.DropColumn(name: "CompanyName", table: "Orders");
            migrationBuilder.DropColumn(name: "ShippingAddress", table: "Orders");
            migrationBuilder.DropColumn(name: "Province", table: "Orders");
            migrationBuilder.DropColumn(name: "District", table: "Orders");
            migrationBuilder.DropColumn(name: "PaymentMethod", table: "Orders");
            migrationBuilder.DropColumn(name: "ShippingMethod", table: "Orders");
            migrationBuilder.DropColumn(name: "NeedInvoice", table: "Orders");
            migrationBuilder.DropColumn(name: "TaxCode", table: "Orders");
            migrationBuilder.DropColumn(name: "VoucherCode", table: "Orders");
            migrationBuilder.DropColumn(name: "CustomerNote", table: "Orders");
            migrationBuilder.DropColumn(name: "ApplicableCategoryIds", table: "Vouchers");
            migrationBuilder.DropColumn(name: "ApplicableProductIds", table: "Vouchers");

            migrationBuilder.AlterColumn<Guid>(
                name: "UserId",
                table: "Orders",
                type: "char(36)",
                nullable: false,
                defaultValue: Guid.Empty,
                oldClrType: typeof(Guid),
                oldType: "char(36)",
                oldNullable: true)
                .Annotation("MySql:CharSet", "ascii")
                .OldAnnotation("MySql:CharSet", "ascii");

            migrationBuilder.AlterColumn<Guid>(
                name: "AddressId",
                table: "Orders",
                type: "char(36)",
                nullable: false,
                defaultValue: Guid.Empty,
                oldClrType: typeof(Guid),
                oldType: "char(36)",
                oldNullable: true)
                .Annotation("MySql:CharSet", "ascii")
                .OldAnnotation("MySql:CharSet", "ascii");
        }
    }
}
