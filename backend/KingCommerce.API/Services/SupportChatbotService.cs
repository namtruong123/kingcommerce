using System.Globalization;
using System.Text;

namespace KingCommerce.API.Services;

public class SupportChatbotService
{
    private const string UrgentSalesContact =
        "Nếu cần gấp hoặc chờ lâu chưa có admin/kinh doanh phản hồi, anh/chị vui lòng liên hệ kinh doanh qua số 0866 638 328 để được hỗ trợ nhanh.";

    public ChatbotReply CreateReply(string message, string customerName)
    {
        var normalized = Normalize(message);

        if (HasAny(normalized, "gap nhan vien", "gap admin", "nguoi that", "tu van vien", "goi lai", "lien he lai"))
        {
            return Escalate(
                $"Dạ {customerName}, em đã chuyển yêu cầu sang nhân viên kinh doanh. Anh/chị vui lòng giữ máy chat, đội ngũ tư vấn sẽ phản hồi sớm."
            );
        }

        if (HasAny(normalized, "bao gia", "gia bao nhieu", "gia san pham", "chiet khau", "combo", "so luong lon", "mua si"))
        {
            return Escalate(
                $"Dạ {customerName}, để báo giá đúng sản phẩm và số lượng, em đã chuyển thông tin sang nhân viên kinh doanh. Anh/chị có thể gửi thêm mã sản phẩm hoặc nhu cầu sử dụng ngay tại đây."
            );
        }

        if (HasAny(normalized, "don hang", "ma don", "tracking", "van don", "theo doi don", "kiem tra don", "don cua toi"))
        {
            return Answer(
                "Anh/chị có thể theo dõi đơn hàng bằng mã đơn tại mục Đơn hàng trên website. Nếu cần kiểm tra chi tiết hơn, hãy gửi mã đơn trong khung chat để nhân viên hỗ trợ tiếp."
            );
        }

        if (HasAny(normalized, "giao hang", "van chuyen", "ship", "phi ship", "nhan hang", "bao lau"))
        {
            return Answer(
                "Thời gian và phí giao hàng phụ thuộc địa chỉ nhận, phương thức vận chuyển và tồn kho của sản phẩm. Khi đặt hàng, hệ thống ghi nhận thông tin giao nhận để admin xác nhận phương án phù hợp."
            );
        }

        if (HasAny(normalized, "thanh toan", "vnpay", "chuyen khoan", "cod", "hoa don", "xuat hoa don"))
        {
            return Answer(
                "Hệ thống hỗ trợ các bước thanh toán trong đơn hàng và có phần thông tin hóa đơn khi checkout. Nếu anh/chị cần xác nhận phương thức thanh toán hoặc xuất hóa đơn cho đơn cụ thể, hãy gửi mã đơn để nhân viên kiểm tra."
            );
        }

        if (HasAny(normalized, "bao hanh", "doi tra", "loi", "hong", "sua chua", "return"))
        {
            return Escalate(
                "Em đã ghi nhận yêu cầu bảo hành hoặc đổi trả. Anh/chị vui lòng gửi thêm mã đơn, tên sản phẩm và mô tả tình trạng để nhân viên hỗ trợ kiểm tra nhanh hơn."
            );
        }

        if (HasAny(normalized, "ton kho", "con hang", "het hang", "san pham nao", "tu van san pham", "chon san pham", "phu hop"))
        {
            return Escalate(
                $"Dạ {customerName}, em đã chuyển nhu cầu tư vấn sản phẩm sang nhân viên kinh doanh. Anh/chị gửi thêm thiết bị đang dùng hoặc thông số cần kết nối để được gợi ý chính xác hơn."
            );
        }

        if (HasAny(normalized, "xin chao", "chao", "hello", "hi", "alo"))
        {
            return Answer(
                $"Chào {customerName}, em là chatbot hỗ trợ khách hàng. Em có thể hỗ trợ nhanh về đơn hàng, giao hàng, thanh toán, bảo hành hoặc chuyển sang nhân viên kinh doanh."
            );
        }

        return Escalate(
            $"Em đã nhận câu hỏi của {customerName}. Nội dung này cần nhân viên hỗ trợ kiểm tra thêm, em đã chuyển hội thoại sang admin kinh doanh."
        );
    }

    private static ChatbotReply Answer(string body)
    {
        return new ChatbotReply(body, false);
    }

    private static ChatbotReply Escalate(string body)
    {
        return new ChatbotReply($"{body}\n\n{UrgentSalesContact}", true);
    }

    private static bool HasAny(string message, params string[] keywords)
    {
        return keywords.Any(keyword => message.Contains(keyword, StringComparison.Ordinal));
    }

    private static string Normalize(string value)
    {
        var decomposed = value.Trim().ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(decomposed.Length);

        foreach (var character in decomposed)
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(character);
            if (category != UnicodeCategory.NonSpacingMark)
                builder.Append(character);
        }

        return builder.ToString()
            .Normalize(NormalizationForm.FormC)
            .Replace('đ', 'd');
    }
}

public record ChatbotReply(string Body, bool NeedsAgent);
