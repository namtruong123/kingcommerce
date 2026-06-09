export type CategoryBrand = {
  name: string;
  slug: string;
};

export type CategoryFilterGroup = {
  title: string;
  options: string[];
};

export type CategoryBanner = {
  title: string;
  subtitle: string;
  image: string;
  tone: "blue" | "orange" | "slate";
};

export type CategoryPageMeta = {
  slug: string;
  querySlug: string;
  title: string;
  shortTitle: string;
  intro: string;
  banners: CategoryBanner[];
  subcategories: Array<{ name: string; slug: string }>;
  brands: CategoryBrand[];
  filterGroups: CategoryFilterGroup[];
  buyingNotes: string[];
  faqs: Array<{ question: string; answer: string }>;
};

export type RootCategoryNavItem = {
  name: string;
  slug: string;
  desc: string;
};

export const rootCategoryNavItems: RootCategoryNavItem[] = [
  { name: "Cáp & Dây kết nối", slug: "cap", desc: "HDMI, DisplayPort, Type-C, USB, LAN" },
  { name: "Hub, Dock & Bộ chuyển đổi", slug: "bo-chuyen", desc: "Hub USB, KVM, switch, adapter" },
  { name: "Thiết bị mạng", slug: "thiet-bi-mang", desc: "Router, switch, RJ45, patch panel" },
  { name: "Camera & An ninh", slug: "camera", desc: "Camera, webcam, đầu ghi, phụ kiện" },
  { name: "Bàn phím, Chuột & Gaming", slug: "ban-phim-chuot-gaming", desc: "Bàn phím, chuột, combo, gaming" },
  { name: "Phụ kiện máy tính", slug: "phu-kien-may-tinh", desc: "Sạc laptop, dock, tản nhiệt, lưu trữ" },
  { name: "Phụ kiện điện thoại", slug: "phu-kien-dien-thoai", desc: "Sạc, cáp, pin dự phòng, tai nghe" },
  { name: "Âm thanh & Micro", slug: "am-thanh", desc: "Loa, micro, phụ kiện âm thanh" },
  { name: "Lưu trữ & Đọc thẻ", slug: "luu-tru-doc-the", desc: "Thẻ nhớ, đầu đọc, box HDD/SSD" },
  { name: "Thiết bị trình chiếu & TV", slug: "trinh-chieu-tv", desc: "TV box, Wi-Fi Display, trình chiếu" },
  { name: "Dụng cụ & Thiết bị khác", slug: "san-pham-khac", desc: "Tester, bộ vít, ổ điện, thiết bị khác" },
];

const categoryChildrenByParent: Record<string, Array<{ name: string; slug: string }>> = {
  cap: [
    { name: "Cáp HDMI", slug: "cap-hdmi" },
    { name: "Cáp VGA", slug: "cap-vga" },
    { name: "Cáp DisplayPort", slug: "cap-displayport" },
    { name: "Cáp DVI", slug: "cap-dvi" },
    { name: "Cáp Type-C", slug: "cap-type-c" },
    { name: "Cáp USB", slug: "cap-usb" },
    { name: "Cáp USB 2.0", slug: "cap-usb-2-0" },
    { name: "Cáp USB 3.0", slug: "cap-usb-3-0" },
    { name: "Cáp mạng LAN", slug: "cap-mang-lan" },
    { name: "Cáp mạng CAT5", slug: "cap-mang-cat5" },
    { name: "Cáp mạng CAT6", slug: "cap-mang-cat6" },
    { name: "Cáp mạng CAT7", slug: "cap-mang-cat7" },
    { name: "Cáp mạng CAT8", slug: "cap-mang-cat8" },
    { name: "Cáp âm thanh / loa", slug: "cap-am-thanh-loa" },
    { name: "Cáp nguồn", slug: "cap-nguon" },
    { name: "Cáp máy in", slug: "cap-may-in" },
    { name: "Cáp camera / BNC", slug: "cap-camera-bnc" },
    { name: "Cáp SATA / HDD", slug: "cap-sata-hdd" },
  ],
  "bo-chuyen": [
    { name: "Hub USB", slug: "hub-usb" },
    { name: "Hub Type-C", slug: "hub-type-c" },
    { name: "Hub - KVM", slug: "hub-kvm" },
    { name: "Docking Station", slug: "docking-station" },
    { name: "Đầu chuyển HDMI", slug: "dau-chuyen-hdmi" },
    { name: "Đầu chuyển VGA", slug: "dau-chuyen-vga" },
    { name: "Đầu chuyển USB", slug: "dau-chuyen-usb" },
    { name: "Đầu chuyển Type-C", slug: "dau-chuyen-type-c" },
    { name: "Bộ chuyển AV / SDI / BNC", slug: "bo-chuyen-av-sdi-bnc" },
    { name: "Switch HDMI / VGA / USB", slug: "switch-hdmi-vga-usb" },
    { name: "KVM Switch", slug: "kvm-switch" },
    { name: "Bộ nối dài HDMI / USB / VGA / AV", slug: "bo-noi-dai-hdmi-usb-vga-av" },
  ],
  "ban-phim-chuot-gaming": [
    { name: "Bàn phím", slug: "ban-phim" },
    { name: "Bàn phím có dây", slug: "ban-phim-co-day" },
    { name: "Bàn phím không dây", slug: "ban-phim-khong-day" },
    { name: "Bàn phím Bluetooth", slug: "ban-phim-bluetooth" },
    { name: "Chuột", slug: "chuot" },
    { name: "Chuột có dây", slug: "chuot-co-day" },
    { name: "Chuột không dây", slug: "chuot-khong-day" },
    { name: "Chuột Bluetooth", slug: "chuot-bluetooth" },
    { name: "Combo bàn phím chuột", slug: "combo" },
    { name: "Lót chuột", slug: "lot-chuot" },
    { name: "Tay cầm chơi game", slug: "tay-cam-choi-game" },
    { name: "Tai nghe gaming", slug: "tai-nghe-gaming" },
    { name: "Ghế gaming", slug: "ghe-gaming" },
  ],
  "phu-kien-may-tinh": [
    { name: "Sạc laptop", slug: "sac-laptop" },
    { name: "Cáp sạc MacBook", slug: "cap-sac-macbook" },
    { name: "Túi laptop", slug: "tui-laptop" },
    { name: "Bàn laptop", slug: "ban-laptop" },
    { name: "Đế tản nhiệt laptop", slug: "de-tan-nhiet-laptop" },
    { name: "Fan CPU", slug: "fan-cpu" },
    { name: "Fan case", slug: "fan-case" },
    { name: "Keo tản nhiệt", slug: "keo-tan-nhiet" },
    { name: "Case máy tính", slug: "case-may-tinh" },
    { name: "Nguồn máy tính", slug: "nguon-may-tinh" },
    { name: "Box SSD / HDD", slug: "box-ssd-hdd" },
    { name: "USB lưu trữ", slug: "usb-luu-tru" },
    { name: "Khóa laptop", slug: "khoa-laptop" },
  ],
  "am-thanh": [
    { name: "Loa vi tính", slug: "loa-vi-tinh" },
    { name: "Loa Bluetooth", slug: "loa-bluetooth" },
    { name: "Loa kéo", slug: "loa-keo" },
    { name: "Loa đa năng", slug: "loa-da-nang" },
    { name: "Micro", slug: "micro" },
    { name: "Micro Bluetooth", slug: "micro-bluetooth" },
    { name: "Giá đỡ micro", slug: "gia-do-micro" },
    { name: "Phụ kiện âm thanh", slug: "phu-kien-am-thanh" },
  ],
};

export const categoryAliases: Record<string, string> = {
  "phu-kien-mobile": "phu-kien-dien-thoai",
  "phu-kien-dien-thoai": "phu-kien-dien-thoai",
  "dau-doi": "bo-chuyen",
  "bo-chuyen-doi": "bo-chuyen",
  "bo-chuyen": "bo-chuyen",
  "hub-dock-bo-chuyen-doi": "bo-chuyen",
  cap: "cap",
  "thiet-bi-mang": "thiet-bi-mang",
  camera: "camera",
  "camera-an-ninh": "camera",
  "ban-phim-chuot": "ban-phim-chuot-gaming",
  "ban-phim-chuot-gaming": "ban-phim-chuot-gaming",
  "ban-phim-dual-mode": "ban-phim-chuot-gaming",
  "am-thanh": "am-thanh",
  "am-thanh-micro": "am-thanh",
  loa: "am-thanh",
  "luu-tru": "luu-tru-doc-the",
  "doc-the": "luu-tru-doc-the",
  "luu-tru-doc-the": "luu-tru-doc-the",
  "trinh-chieu": "trinh-chieu-tv",
  "trinh-chieu-tv": "trinh-chieu-tv",
  "san-pham-khac": "san-pham-khac",
  "phu-kien-may-tinh": "phu-kien-may-tinh",
};

export const categoryPageMetas: CategoryPageMeta[] = [
  {
    slug: "cap",
    querySlug: "cap",
    title: "Cáp & dây kết nối",
    shortTitle: "Cáp",
    intro: "Đầy đủ cáp HDMI, DisplayPort, Type-C, USB, LAN, VGA và cáp nguồn cho cửa hàng, văn phòng, phòng máy và dự án kỹ thuật.",
    banners: [
      {
        title: "Cáp kết nối sẵn kho",
        subtitle: "Chọn nhanh theo chuẩn cổng, chiều dài và nhu cầu trình chiếu.",
        image: "https://images.unsplash.com/photo-1555617981-dac3880eac6e?auto=format&fit=crop&w=1200&q=80",
        tone: "blue",
      },
      {
        title: "Cáp HDMI, Type-C, LAN",
        subtitle: "Hàng UNITEK, DTECH, KingMaster, MT-VIKI có VAT và bảo hành rõ ràng.",
        image: "https://images.unsplash.com/photo-1601524909162-ae8725290836?auto=format&fit=crop&w=1200&q=80",
        tone: "orange",
      },
    ],
    subcategories: [
      { name: "Cáp HDMI", slug: "cap-hdmi" },
      { name: "Cáp Type-C", slug: "cap-type-c" },
      { name: "Cáp USB", slug: "cap-usb" },
      { name: "Cáp mạng LAN", slug: "cap-mang-lan" },
      { name: "Cáp DisplayPort", slug: "cap-displayport" },
      { name: "Cáp âm thanh", slug: "cap-am-thanh-loa" },
      { name: "Cáp nguồn", slug: "cap-nguon" },
    ],
    brands: [
      { name: "UNITEK", slug: "unitek" },
      { name: "DTECH", slug: "dtech" },
      { name: "KINGMASTER", slug: "kingmaster" },
      { name: "MT-VIKI", slug: "mt-viki" },
      { name: "M-PARD", slug: "m-pard" },
    ],
    filterGroups: [
      { title: "Chuẩn kết nối", options: ["HDMI", "Type-C", "USB 3.0", "DisplayPort", "VGA", "LAN RJ45"] },
      { title: "Chiều dài", options: ["Dưới 1m", "1m - 2m", "3m - 5m", "Trên 10m"] },
      { title: "Nhu cầu", options: ["Trình chiếu 4K", "Văn phòng", "Phòng net", "Camera", "Máy in"] },
    ],
    buyingNotes: [
      "Nên chọn cáp đúng chuẩn cổng và độ phân giải của thiết bị đang dùng.",
      "Với HDMI 4K/60Hz hoặc 8K, ưu tiên cáp có thông số băng thông rõ ràng.",
      "Đơn số lượng lớn có thể cân đối theo chiều dài và tồn kho từng thương hiệu.",
    ],
    faqs: [
      {
        question: "Cáp HDMI 2.0 và 2.1 khác nhau thế nào?",
        answer: "HDMI 2.1 có băng thông cao hơn, phù hợp 4K tần số quét cao hoặc 8K. Nếu chỉ trình chiếu 4K/60Hz, HDMI 2.0 vẫn đáp ứng tốt.",
      },
      {
        question: "Có hỗ trợ báo giá theo số lượng không?",
        answer: "Có. Huy Phát có thể hỗ trợ báo giá theo mã hàng, chiều dài và số lượng cho đại lý hoặc dự án.",
      },
    ],
  },
  {
    slug: "bo-chuyen",
    querySlug: "bo-chuyen",
    title: "Hub, KVM & bộ chuyển đổi",
    shortTitle: "Bộ chuyển",
    intro: "Giải pháp chuyển đổi HDMI, VGA, USB, Type-C, capture, extender và KVM cho phòng họp, kỹ thuật, livestream và trình chiếu.",
    banners: [
      {
        title: "Chuyển đổi đúng chuẩn",
        subtitle: "Từ Type-C Hub đến KVM Switch, chọn đúng cổng để kết nối ổn định.",
        image: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=1200&q=80",
        tone: "slate",
      },
      {
        title: "Hub, splitter, extender",
        subtitle: "Sản phẩm phù hợp lắp đặt phòng họp, máy chiếu, camera và thiết bị AV.",
        image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80",
        tone: "blue",
      },
    ],
    subcategories: [
      { name: "Hub USB", slug: "hub-usb" },
      { name: "Hub Type-C", slug: "hub-type-c" },
      { name: "Hub - KVM", slug: "hub-kvm" },
      { name: "KVM Switch", slug: "kvm-switch" },
      { name: "HDMI/VGA", slug: "dau-chuyen-hdmi" },
      { name: "Capture", slug: "bo-chuyen-av-sdi-bnc" },
      { name: "Extender", slug: "bo-noi-dai-hdmi-usb-vga-av" },
    ],
    brands: [
      { name: "UNITEK", slug: "unitek" },
      { name: "MT-VIKI", slug: "mt-viki" },
      { name: "DTECH", slug: "dtech" },
      { name: "KINGMASTER", slug: "kingmaster" },
      { name: "Ezcap", slug: "ezcap" },
      { name: "M-PARD", slug: "m-pard" },
    ],
    filterGroups: [
      { title: "Cổng vào", options: ["USB-C", "HDMI", "VGA", "USB-A", "Mini DP"] },
      { title: "Cổng ra", options: ["HDMI", "VGA", "LAN", "USB", "Audio"] },
      { title: "Nhu cầu", options: ["Trình chiếu", "Livestream", "Chia màn hình", "Điều khiển 2 máy", "Nối dài tín hiệu"] },
    ],
    buyingNotes: [
      "Hãy xác định cổng vào, cổng ra và độ phân giải cần dùng trước khi chọn bộ chuyển.",
      "KVM cần kiểm tra số máy tính, chuẩn màn hình và cổng USB cho phím chuột.",
      "Với extender, khoảng cách thực tế và loại dây mạng ảnh hưởng lớn đến độ ổn định.",
    ],
    faqs: [
      {
        question: "Bộ chuyển Type-C sang HDMI có cần cấp nguồn không?",
        answer: "Nhiều mẫu không cần nguồn riêng, nhưng hub nhiều cổng hoặc xuất hình ảnh liên tục nên ưu tiên mẫu có PD để ổn định hơn.",
      },
      {
        question: "KVM có dùng được cho máy tính và laptop cùng lúc không?",
        answer: "Được nếu cả hai thiết bị đáp ứng đúng cổng vào của KVM và màn hình dùng chuẩn đầu ra tương ứng.",
      },
    ],
  },
  {
    slug: "thiet-bi-mang",
    querySlug: "thiet-bi-mang",
    title: "Thiết bị mạng",
    shortTitle: "Mạng",
    intro: "Router, switch, đầu mạng RJ45, patch panel, cáp mạng cuộn và linh kiện mạng cho hệ thống văn phòng, nhà xưởng và cửa hàng.",
    banners: [
      {
        title: "Mạng ổn định cho văn phòng",
        subtitle: "Phụ kiện LAN, switch, đầu bấm và tester để thi công gọn và nhanh.",
        image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80",
        tone: "blue",
      },
      {
        title: "Đầy đủ linh kiện thi công",
        subtitle: "RJ45, patch panel, cáp cuộn và thiết bị kiểm tra kết nối.",
        image: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=1200&q=80",
        tone: "slate",
      },
    ],
    subcategories: [
      { name: "Router / Switch", slug: "router-switch-mang" },
      { name: "Wi-Fi", slug: "wi-fi" },
      { name: "Đầu mạng RJ45", slug: "dau-mang-rj45" },
      { name: "Patch Panel", slug: "patch-panel" },
      { name: "Cáp mạng cuộn", slug: "cap-mang-cuon" },
      { name: "Máy chấm công", slug: "may-cham-cong" },
    ],
    brands: [
      { name: "DTECH", slug: "dtech" },
      { name: "UNITEK", slug: "unitek" },
      { name: "KINGMASTER", slug: "kingmaster" },
      { name: "MT-VIKI", slug: "mt-viki" },
    ],
    filterGroups: [
      { title: "Tốc độ", options: ["100Mbps", "Gigabit", "2.5Gbps", "PoE"] },
      { title: "Loại lắp đặt", options: ["Văn phòng", "Camera", "Nhà xưởng", "Phòng net"] },
      { title: "Phụ kiện", options: ["Đầu RJ45", "Patch panel", "Cáp cuộn", "Tester"] },
    ],
    buyingNotes: [
      "Hệ thống camera nên cân nhắc switch PoE và cáp mạng chất lượng tốt.",
      "Mạng văn phòng nên chọn thiết bị Gigabit để tránh nghẽn băng thông.",
      "Khi thi công nhiều điểm, nên tính thêm đầu mạng và patch cord dự phòng.",
    ],
    faqs: [
      {
        question: "Cat5e và Cat6 nên chọn loại nào?",
        answer: "Cat6 phù hợp hơn nếu cần Gigabit ổn định và dự phòng nâng cấp, Cat5e vẫn dùng tốt cho nhu cầu cơ bản.",
      },
      {
        question: "Có phụ kiện cho hệ thống camera IP không?",
        answer: "Có, danh mục mạng có cáp, đầu RJ45, switch và phụ kiện thi công cho camera IP.",
      },
    ],
  },
  {
    slug: "camera",
    querySlug: "camera",
    title: "Camera & an ninh",
    shortTitle: "Camera",
    intro: "Camera quan sát, webcam, đầu ghi, đầu BNC, nguồn camera và phụ kiện an ninh cho cửa hàng, văn phòng và gia đình.",
    banners: [
      {
        title: "Camera quan sát và webcam",
        subtitle: "Từ lắp đặt an ninh đến họp trực tuyến, dễ chọn theo nhu cầu sử dụng.",
        image: "https://images.unsplash.com/photo-1557324232-b8917d3c3dcb?auto=format&fit=crop&w=1200&q=80",
        tone: "slate",
      },
      {
        title: "Phụ kiện camera đầy đủ",
        subtitle: "Nguồn, đầu BNC, cáp camera và đầu ghi cho thi công nhanh.",
        image: "https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=1200&q=80",
        tone: "blue",
      },
    ],
    subcategories: [
      { name: "Camera quan sát", slug: "camera-quan-sat" },
      { name: "Camera IP", slug: "camera-ip" },
      { name: "Webcam", slug: "webcam" },
      { name: "Đầu ghi camera", slug: "dau-ghi-camera" },
      { name: "Phụ kiện camera", slug: "phu-kien-camera" },
      { name: "Nguồn camera", slug: "nguon-camera" },
    ],
    brands: [
      { name: "KINGMASTER", slug: "kingmaster" },
      { name: "DTECH", slug: "dtech" },
      { name: "UNITEK", slug: "unitek" },
      { name: "MT-VIKI", slug: "mt-viki" },
    ],
    filterGroups: [
      { title: "Nhu cầu", options: ["Quan sát cửa hàng", "Họp online", "Camera hành trình", "Lắp đặt ngoài trời"] },
      { title: "Kết nối", options: ["IP", "Analog", "USB", "BNC"] },
      { title: "Phụ kiện", options: ["Nguồn", "Đầu ghi", "Đầu BNC", "Cáp camera"] },
    ],
    buyingNotes: [
      "Cần xác định môi trường lắp đặt trong nhà hay ngoài trời trước khi chọn camera.",
      "Hệ thống camera IP nên đi kèm switch và cáp mạng phù hợp.",
      "Webcam cho họp online nên ưu tiên độ phân giải và khả năng thu âm.",
    ],
    faqs: [
      {
        question: "Camera IP có cần đầu ghi không?",
        answer: "Tùy hệ thống. Một số camera có thể lưu cloud hoặc thẻ nhớ, nhưng lắp đặt nhiều mắt nên dùng đầu ghi để quản lý tập trung.",
      },
      {
        question: "Webcam có dùng cho PC và laptop được không?",
        answer: "Có, phần lớn webcam USB có thể dùng nhanh với PC và laptop.",
      },
    ],
  },
  {
    slug: "ban-phim-chuot-gaming",
    querySlug: "ban-phim-chuot-gaming",
    title: "Bàn phím, chuột & gaming",
    shortTitle: "Bàn phím chuột",
    intro: "Bàn phím, chuột, combo, lót chuột, tai nghe gaming và phụ kiện setup cho văn phòng, phòng net, học tập và giải trí.",
    banners: [
      {
        title: "Combo bàn phím chuột dễ bán",
        subtitle: "Nhiều mẫu có dây, không dây, Bluetooth và gaming giá tốt.",
        image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1200&q=80",
        tone: "blue",
      },
      {
        title: "Setup gọn cho bàn làm việc",
        subtitle: "MOFII, JEDEL, R8, KINGMASTER và các dòng mousepad bán chạy.",
        image: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=1200&q=80",
        tone: "orange",
      },
    ],
    subcategories: [
      { name: "Bàn phím", slug: "ban-phim" },
      { name: "Bàn phím có dây", slug: "ban-phim-co-day" },
      { name: "Bàn phím không dây", slug: "ban-phim-khong-day" },
      { name: "Chuột", slug: "chuot" },
      { name: "Chuột có dây", slug: "chuot-co-day" },
      { name: "Chuột không dây", slug: "chuot-khong-day" },
      { name: "Chuột Bluetooth", slug: "chuot-bluetooth" },
      { name: "Combo", slug: "combo" },
      { name: "Lót chuột", slug: "lot-chuot" },
      { name: "Tai nghe gaming", slug: "tai-nghe-gaming" },
    ],
    brands: [
      { name: "MOFII", slug: "mofii" },
      { name: "JEDEL", slug: "jedel" },
      { name: "R8", slug: "r8" },
      { name: "KINGMASTER", slug: "kingmaster" },
      { name: "M-PARD", slug: "m-pard" },
    ],
    filterGroups: [
      { title: "Kết nối", options: ["Có dây", "Không dây 2.4G", "Bluetooth", "USB"] },
      { title: "Nhu cầu", options: ["Văn phòng", "Gaming", "Phòng net", "Mini layout", "Combo tiết kiệm"] },
      { title: "Tính năng", options: ["LED RGB", "Phím cơ", "Silent click", "DPI cao"] },
    ],
    buyingNotes: [
      "Văn phòng nên ưu tiên combo không dây gọn, dễ triển khai nhiều máy.",
      "Gaming nên xem DPI, switch phím, LED và độ bền keycap.",
      "Phòng net có thể chọn combo đồng bộ để dễ bảo hành và thay thế.",
    ],
    faqs: [
      {
        question: "Bàn phím không dây có dùng được với laptop không?",
        answer: "Có, nếu laptop có USB receiver hoặc Bluetooth tùy mẫu bàn phím.",
      },
      {
        question: "Combo bàn phím chuột có bảo hành không?",
        answer: "Có, sản phẩm Huy Phát phân phối có thông tin bảo hành theo từng hãng.",
      },
    ],
  },
  {
    slug: "phu-kien-may-tinh",
    querySlug: "phu-kien-may-tinh",
    title: "Phụ kiện máy tính",
    shortTitle: "Phụ kiện máy tính",
    intro: "Sạc laptop, túi laptop, đế tản nhiệt, fan CPU, case máy tính, nguồn máy tính, Box SSD/HDD, USB lưu trữ và phụ kiện máy tính khác.",
    banners: [
      {
        title: "Phụ kiện máy tính sẵn kho",
        subtitle: "Sạc laptop, fan, case và phụ kiện tản nhiệt cho cửa hàng và kỹ thuật.",
        image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1200&q=80",
        tone: "blue",
      },
      {
        title: "Upgrade PC gọn và nhanh",
        subtitle: "Fan, case, nguồn, Box SSD/HDD và linh kiện máy tính khác.",
        image: "https://images.unsplash.com/photo-1591290621749-9c1c0b92f122?auto=format&fit=crop&w=1200&q=80",
        tone: "orange",
      },
    ],
    subcategories: [
      { name: "Sạc laptop", slug: "sac-laptop" },
      { name: "Cáp sạc MacBook", slug: "cap-sac-macbook" },
      { name: "Túi laptop", slug: "tui-laptop" },
      { name: "Bàn laptop", slug: "ban-laptop" },
      { name: "Đế tản nhiệt laptop", slug: "de-tan-nhiet-laptop" },
      { name: "Fan CPU", slug: "fan-cpu" },
      { name: "Fan case", slug: "fan-case" },
      { name: "Case máy tính", slug: "case-may-tinh" },
      { name: "Nguồn máy tính", slug: "nguon-may-tinh" },
      { name: "Box SSD / HDD", slug: "box-ssd-hdd" },
      { name: "USB lưu trữ", slug: "usb-luu-tru" },
      { name: "Khóa laptop", slug: "khoa-laptop" },
    ],
    brands: [
      { name: "KINGMASTER", slug: "kingmaster" },
      { name: "UNITEK", slug: "unitek" },
      { name: "DTECH", slug: "dtech" },
      { name: "M-PARD", slug: "m-pard" },
    ],
    filterGroups: [
      { title: "Loại phụ kiện", options: ["Sạc laptop", "Fan & tản nhiệt", "Case & nguồn", "Lưu trữ", "Túi & bảo vệ"] },
      { title: "Nhu cầu", options: ["Laptop chơi game", "Laptop văn phòng", "Nâng cấp PC", "Tản nhiệt ngoài"] },
      { title: "Tính năng", options: ["Sạc nhanh", "Tự động điều chỉnh tốc độ", "Ngắn gọn", "Chứng chỉ"] },
    ],
    buyingNotes: [
      "Khi chọn sạc laptop, cần đảm bảo wattage và cổng nối tương thích với model.",
      "Fan CPU nên kiểm tra kích thước socket (LGA1200, AM4, etc.) trước khi mua.",
      "Box SSD/HDD phù hợp cho khách nâng cấp lưu trữ, cần xác định loại ổ cứng (2.5\", M.2, 3.5\").",
    ],
    faqs: [
      {
        question: "Sạc laptop có thể dùng cho các hãng khác không?",
        answer: "Chỉ được nếu wattage và cổng nối giống hệt. Nên kiểm tra trước hoặc dùng sạc chính hãng của hãng đó.",
      },
      {
        question: "Fan CPU có cần keo tản nhiệt không?",
        answer: "Có, keo tản nhiệt giúp truyền tải nhiệt tốt hơn giữa CPU và fan. Sản phẩm thường đi kèm keo sẵn.",
      },
    ],
  },
  {
    slug: "phu-kien-dien-thoai",
    querySlug: "phu-kien-dien-thoai",
    title: "Phụ kiện điện thoại",
    shortTitle: "Phụ kiện mobile",
    intro: "Sạc điện thoại, cáp sạc, pin dự phòng, tai nghe, đế điện thoại, sạc xe hơi, ốp lưng và dán màn hình.",
    banners: [
      {
        title: "Phụ kiện mobile sẵn kho",
        subtitle: "Sạc, cáp, tai nghe và đế giữ điện thoại cho cửa hàng bán lẻ.",
        image: "https://images.unsplash.com/photo-1512499617640-c2f999098c01?auto=format&fit=crop&w=1200&q=80",
        tone: "orange",
      },
      {
        title: "Bán lẻ dễ, gom đơn nhanh",
        subtitle: "Nhiều mức giá, dễ tư vấn theo cổng sạc và thiết bị đang dùng.",
        image: "https://images.unsplash.com/photo-1585060544812-6b45742d762f?auto=format&fit=crop&w=1200&q=80",
        tone: "blue",
      },
    ],
    subcategories: [
      { name: "Sạc điện thoại", slug: "sac-dien-thoai" },
      { name: "Cáp sạc điện thoại", slug: "cap-sac-dien-thoai" },
      { name: "Pin sạc dự phòng", slug: "pin-sac-du-phong" },
      { name: "Tai nghe điện thoại", slug: "tai-nghe-dien-thoai" },
      { name: "Đế điện thoại", slug: "de-dien-thoai" },
      { name: "Sạc xe hơi", slug: "sac-xe-hoi" },
    ],
    brands: [
      { name: "KINGMASTER", slug: "kingmaster" },
      { name: "UNITEK", slug: "unitek" },
      { name: "MOFII", slug: "mofii" },
      { name: "DTECH", slug: "dtech" },
    ],
    filterGroups: [
      { title: "Cổng sạc", options: ["Type-C", "Lightning", "USB-A", "Micro USB"] },
      { title: "Công suất", options: ["Dưới 20W", "20W - 33W", "45W trở lên", "Sạc nhanh"] },
      { title: "Nhu cầu", options: ["Du lịch", "Bán lẻ", "Văn phòng", "Ô tô"] },
    ],
    buyingNotes: [
      "Sạc nhanh cần dùng đúng cáp và củ sạc hỗ trợ chuẩn tương ứng.",
      "Pin dự phòng nên cân bằng dung lượng, công suất và kích thước.",
      "Cửa hàng bán lẻ nên gom các dòng Type-C, Lightning và sạc ô tô bán chạy.",
    ],
    faqs: [
      {
        question: "Sạc nhanh có làm chai pin không?",
        answer: "Nếu dùng sạc chính hãng, đúng chuẩn và thiết bị hỗ trợ, máy sẽ tự quản lý dòng sạc an toàn.",
      },
      {
        question: "Cáp Type-C có sạc được laptop không?",
        answer: "Chỉ các mẫu cáp có công suất phù hợp như 60W, 100W mới nên dùng cho laptop.",
      },
    ],
  },
  {
    slug: "luu-tru-doc-the",
    querySlug: "luu-tru-doc-the",
    title: "Lưu trữ & Đọc thẻ",
    shortTitle: "Lưu trữ",
    intro: "Ổ cứng ngoài, thẻ nhớ, đầu đọc thẻ, hub USB lưu trữ và phụ kiện lưu trữ dữ liệu cho máy tính, laptop, điện thoại và camera.",
    banners: [
      {
        title: "Giải pháp lưu trữ an toàn",
        subtitle: "Ổ cứng ngoài, thẻ nhớ chất lượng cao và phụ kiện lưu trữ dữ liệu.",
        image: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=1200&q=80",
        tone: "blue",
      },
      {
        title: "Đầu đọc thẻ và backup",
        subtitle: "Đầu đọc thẻ SD, CF, USB lưu trữ cho công việc lưu trữ nhanh.",
        image: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80",
        tone: "slate",
      },
    ],
    subcategories: [
      { name: "Ổ cứng ngoài", slug: "o-cung-ngoai" },
      { name: "Thẻ nhớ", slug: "the-nho" },
      { name: "Đầu đọc thẻ", slug: "dau-doc-the" },
      { name: "USB lưu trữ", slug: "usb-luu-tru" },
    ],
    brands: [
      { name: "KINGMASTER", slug: "kingmaster" },
      { name: "UNITEK", slug: "unitek" },
      { name: "DTECH", slug: "dtech" },
      { name: "M-PARD", slug: "m-pard" },
    ],
    filterGroups: [
      { title: "Loại lưu trữ", options: ["Ổ cứng ngoài", "Thẻ nhớ", "USB", "Đầu đọc thẻ"] },
      { title: "Dung lượng", options: ["64GB - 256GB", "512GB - 1TB", "2TB - 4TB", "Trên 4TB"] },
      { title: "Nhu cầu", options: ["Backup dữ liệu", "Di động", "Máy ảnh", "Camera hành trình"] },
    ],
    buyingNotes: [
      "Chọn ổ cứng ngoài có bảo vệ chống sốc nếu cần di chuyển thường xuyên.",
      "Thẻ nhớ nên kiểm tra tốc độ ghi để phù hợp với thiết bị (camera, drone, v.v.).",
      "Đầu đọc thẻ cần tương thích với loại thẻ sử dụng (SD, CF, microSD, v.v.).",
    ],
    faqs: [
      {
        question: "Ổ cứng ngoài có cần driver không?",
        answer: "Phần lớn ổ cứng ngoài USB cắm vào là nhận diện ngay, không cần driver thêm.",
      },
      {
        question: "Thẻ nhớ nào phù hợp cho camera hành trình?",
        answer: "Cần thẻ nhớ có tốc độ ghi cao (ít nhất Class 10 hoặc U3), phù hợp quay video liên tục.",
      },
    ],
  },
  {
    slug: "trinh-chieu-tv",
    querySlug: "trinh-chieu-tv",
    title: "Thiết bị trình chiếu & TV",
    shortTitle: "Trình chiếu",
    intro: "Máy chiếu, tường kính tương tác, cáp HDMI, splitter video và phụ kiện trình chiếu cho phòng họp, sự kiện và giáo dục.",
    banners: [
      {
        title: "Giải pháp trình chiếu chuyên nghiệp",
        subtitle: "Máy chiếu HD, 4K, tường kính tương tác cho phòng họp và sự kiện.",
        image: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80",
        tone: "blue",
      },
      {
        title: "Phụ kiện trình chiếu đầy đủ",
        subtitle: "Cáp HDMI, splitter, extender và phụ kiện hỗ trợ trình chiếu.",
        image: "https://images.unsplash.com/photo-1591290621749-9c1c0b92f122?auto=format&fit=crop&w=1200&q=80",
        tone: "orange",
      },
    ],
    subcategories: [
      { name: "Máy chiếu", slug: "may-chieu" },
      { name: "Tường kính tương tác", slug: "tuong-kinh-tuong-tac" },
      { name: "Màn chiếu", slug: "man-chieu" },
      { name: "Cáp HDMI trình chiếu", slug: "cap-hdmi-trinh-chieu" },
      { name: "Splitter video", slug: "splitter-video" },
    ],
    brands: [
      { name: "KINGMASTER", slug: "kingmaster" },
      { name: "UNITEK", slug: "unitek" },
      { name: "DTECH", slug: "dtech" },
      { name: "MT-VIKI", slug: "mt-viki" },
    ],
    filterGroups: [
      { title: "Loại thiết bị", options: ["Máy chiếu", "Tường kính", "Màn chiếu", "Phụ kiện"] },
      { title: "Độ phân giải", options: ["HD (720p)", "Full HD (1080p)", "2K", "4K"] },
      { title: "Nhu cầu", options: ["Phòng họp", "Giáo dục", "Sự kiện", "Phòng net"] },
    ],
    buyingNotes: [
      "Máy chiếu cần chọn theo độ sáng (lumens) phù hợp với môi trường sử dụng.",
      "Màn chiếu nên có kích thước tương ứng với khoảng cách chiếu từ máy chiếu.",
      "Cáp HDMI cho trình chiếu nên có chiều dài phù hợp và chuẩn 2.0 trở lên.",
    ],
    faqs: [
      {
        question: "Máy chiếu nào phù hợp cho phòng họp nhỏ?",
        answer: "Máy chiếu độ sáng 3000-5000 lumens, độ phân giải Full HD hoặc 4K phù hợp cho phòng họp nhỏ đến vừa.",
      },
      {
        question: "Cái màn chiếu có thực sự cần thiết không?",
        answer: "Màn chiếu chuyên dụng giúp hình ảnh sắc nét hơn so với chiếu lên tường, nhất là trong môi trường có ánh sáng.",
      },
    ],
  },
  {
    slug: "san-pham-khac",
    querySlug: "san-pham-khac",
    title: "Dụng cụ & Thiết bị khác",
    shortTitle: "Sản phẩm khác",
    intro: "Các dụng cụ, thiết bị và phụ kiện điện tử khác không thuộc danh mục chính nhưng vẫn hữu ích cho công việc và sinh hoạt.",
    banners: [
      {
        title: "Đa dạng phụ kiện hữu ích",
        subtitle: "Tìm những sản phẩm hay không trong danh mục chính của Huy Phát.",
        image: "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=1200&q=80",
        tone: "slate",
      },
      {
        title: "Giải pháp khác cho nhu cầu đặc biệt",
        subtitle: "Liên hệ để tìm sản phẩm phù hợp không có trong danh sách.",
        image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=1200&q=80",
        tone: "blue",
      },
    ],
    subcategories: [
      { name: "Các sản phẩm khác", slug: "san-pham-khac" },
    ],
    brands: [
      { name: "KINGMASTER", slug: "kingmaster" },
      { name: "UNITEK", slug: "unitek" },
      { name: "DTECH", slug: "dtech" },
      { name: "M-PARD", slug: "m-pard" },
    ],
    filterGroups: [
      { title: "Loại sản phẩm", options: ["Phụ kiện", "Dụng cụ", "Thiết bị", "Linh kiện"] },
      { title: "Nhu cầu", options: ["Lắp ráp", "Bảo trì", "Đặc biệt", "Khác"] },
    ],
    buyingNotes: [
      "Liên hệ với đội bán hàng để tìm sản phẩm hoặc tư vấn theo nhu cầu cụ thể.",
      "Huy Phát có khả năng cung cấp hoặc đặt mua sản phẩm không có trong danh sách.",
    ],
    faqs: [
      {
        question: "Không tìm thấy sản phẩm cần?",
        answer: "Liên hệ Huy Phát để tư vấn và tìm kiếm sản phẩm phù hợp với nhu cầu của bạn.",
      },
    ],
  },
  {
    slug: "am-thanh",
    querySlug: "am-thanh",
    title: "Âm thanh & micro",
    shortTitle: "Âm thanh",
    intro: "Loa Bluetooth, loa vi tính, loa kéo, micro, giá đỡ micro và phụ kiện âm thanh cho làm việc, giải trí và bán lẻ.",
    banners: [
      {
        title: "Loa và micro bán chạy",
        subtitle: "Phù hợp bàn làm việc, cửa hàng, karaoke mini và học online.",
        image: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1200&q=80",
        tone: "blue",
      },
      {
        title: "Âm thanh gọn, dễ tư vấn",
        subtitle: "Kisonli, JEDEL, M-PARD, MOFII và nhiều mẫu giá tốt.",
        image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=1200&q=80",
        tone: "slate",
      },
    ],
    subcategories: [
      { name: "Loa vi tính", slug: "loa-vi-tinh" },
      { name: "Loa Bluetooth", slug: "loa-bluetooth" },
      { name: "Loa kéo", slug: "loa-keo" },
      { name: "Micro", slug: "micro" },
      { name: "Micro Bluetooth", slug: "micro-bluetooth" },
      { name: "Phụ kiện âm thanh", slug: "phu-kien-am-thanh" },
    ],
    brands: [
      { name: "Kisonli", slug: "kisonli" },
      { name: "JEDEL", slug: "jedel" },
      { name: "M-PARD", slug: "m-pard" },
      { name: "MOFII", slug: "mofii" },
      { name: "KINGMASTER", slug: "kingmaster" },
    ],
    filterGroups: [
      { title: "Loại sản phẩm", options: ["Loa Bluetooth", "Loa vi tính", "Micro", "Tai nghe", "Soundbar"] },
      { title: "Kết nối", options: ["Bluetooth", "USB", "Jack 3.5mm", "Thẻ nhớ"] },
      { title: "Nhu cầu", options: ["Làm việc", "Karaoke", "Học online", "Cửa hàng"] },
    ],
    buyingNotes: [
      "Loa vi tính nên xem công suất, kích thước bàn và cổng cấp nguồn.",
      "Micro Bluetooth phù hợp thuyết trình và karaoke mini.",
      "Cửa hàng có thể gom loa nhỏ, tai nghe và phụ kiện âm thanh để tăng giá trị đơn hàng.",
    ],
    faqs: [
      {
        question: "Loa Bluetooth có dùng với laptop được không?",
        answer: "Có, laptop có Bluetooth hoặc dùng thêm USB Bluetooth sẽ kết nối được.",
      },
      {
        question: "Micro Bluetooth có cần loa riêng không?",
        answer: "Tùy mẫu. Một số micro có loa tích hợp, một số cần kết nối với loa ngoài.",
      },
    ],
  },
];

const metaBySlug = new Map(categoryPageMetas.map((meta) => [meta.slug, meta]));

const categoryDisplayNames: Record<string, string> = {
  cap: "Cáp & dây kết nối",
  "cap-hdmi": "Cáp HDMI",
  "cap-vga": "Cáp VGA",
  "cap-displayport": "Cáp DisplayPort",
  "cap-type-c": "Cáp Type-C",
  "cap-usb": "Cáp USB",
  "cap-mang-lan": "Cáp mạng LAN",
  "cap-am-thanh-loa": "Cáp âm thanh",
  "cap-nguon": "Cáp nguồn",
  "bo-chuyen": "Hub, KVM & bộ chuyển đổi",
  "hub-usb": "Hub USB",
  "hub-type-c": "Hub Type-C",
  "hub-kvm": "Hub - KVM",
  "kvm-switch": "KVM Switch",
  "dau-chuyen-hdmi": "Đầu chuyển HDMI",
  "dau-chuyen-vga": "Đầu chuyển VGA",
  "bo-chuyen-av-sdi-bnc": "Bộ chuyển AV / SDI / BNC",
  "bo-noi-dai-hdmi-usb-vga-av": "Bộ nối dài HDMI / USB / VGA / AV",
  "thiet-bi-mang": "Thiết bị mạng",
  "router-switch-mang": "Router / Switch mạng",
  "wi-fi": "Wi-Fi",
  "dau-mang-rj45": "Đầu mạng RJ45",
  "patch-panel": "Patch Panel",
  "cap-mang-cuon": "Cáp mạng cuộn",
  "camera": "Camera & an ninh",
  "camera-quan-sat": "Camera quan sát",
  "camera-ip": "Camera IP",
  webcam: "Webcam",
  "dau-ghi-camera": "Đầu ghi camera",
  "phu-kien-camera": "Phụ kiện camera",
  "nguon-camera": "Nguồn camera",
  "ban-phim-chuot-gaming": "Bàn phím, chuột & gaming",
  "ban-phim": "Bàn phím",
  "ban-phim-co-day": "Bàn phím có dây",
  "ban-phim-khong-day": "Bàn phím không dây",
  chuot: "Chuột",
  "chuot-co-day": "Chuột có dây",
  "chuot-khong-day": "Chuột không dây",
  "chuot-bluetooth": "Chuột Bluetooth",
  combo: "Combo bàn phím chuột",
  "lot-chuot": "Lót chuột",
  "tai-nghe-gaming": "Tai nghe gaming",
  "phu-kien-may-tinh": "Phụ kiện máy tính",
  "sac-laptop": "Sạc laptop",
  "cap-sac-macbook": "Cáp sạc MacBook",
  "tui-laptop": "Túi laptop",
  "ban-laptop": "Bàn laptop",
  "de-tan-nhiet-laptop": "Đế tản nhiệt laptop",
  "fan-cpu": "Fan CPU",
  "fan-case": "Fan case",
  "keo-tan-nhiet": "Keo tản nhiệt",
  "case-may-tinh": "Case máy tính",
  "nguon-may-tinh": "Nguồn máy tính",
  "box-ssd-hdd": "Box SSD / HDD",
  "usb-luu-tru": "USB lưu trữ",
  "khoa-laptop": "Khóa laptop",
  "luu-tru-doc-the": "Lưu trữ & Đọc thẻ",
  "o-cung-ngoai": "Ổ cứng ngoài",
  "the-nho": "Thẻ nhớ",
  "dau-doc-the": "Đầu đọc thẻ",
  "trinh-chieu-tv": "Thiết bị trình chiếu & TV",
  "may-chieu": "Máy chiếu",
  "tuong-kinh-tuong-tac": "Tường kính tương tác",
  "man-chieu": "Màn chiếu",
  "cap-hdmi-trinh-chieu": "Cáp HDMI trình chiếu",
  "splitter-video": "Splitter video",
  "san-pham-khac": "Dụng cụ & Thiết bị khác",
  "phu-kien-dien-thoai": "Phụ kiện điện thoại",
  "sac-dien-thoai": "Sạc điện thoại",
  "cap-sac-dien-thoai": "Cáp sạc điện thoại",
  "pin-sac-du-phong": "Pin sạc dự phòng",
  "tai-nghe-dien-thoai": "Tai nghe điện thoại",
  "de-dien-thoai": "Đế điện thoại",
  "sac-xe-hoi": "Sạc xe hơi",
  "am-thanh": "Âm thanh & micro",
  "loa-vi-tinh": "Loa vi tính",
  "loa-bluetooth": "Loa Bluetooth",
  "loa-keo": "Loa kéo",
  micro: "Micro",
  "micro-bluetooth": "Micro Bluetooth",
  "phu-kien-am-thanh": "Phụ kiện âm thanh",
};

Object.assign(categoryDisplayNames, {
  cap: "Cáp & Dây kết nối",
  "cap-hdmi": "Cáp HDMI",
  "cap-vga": "Cáp VGA",
  "cap-displayport": "Cáp DisplayPort",
  "cap-dvi": "Cáp DVI",
  "cap-type-c": "Cáp Type-C",
  "cap-usb": "Cáp USB",
  "cap-usb-2-0": "Cáp USB 2.0",
  "cap-usb-3-0": "Cáp USB 3.0",
  "cap-mang-lan": "Cáp mạng LAN",
  "cap-mang-cat5": "Cáp mạng CAT5",
  "cap-mang-cat6": "Cáp mạng CAT6",
  "cap-mang-cat7": "Cáp mạng CAT7",
  "cap-mang-cat8": "Cáp mạng CAT8",
  "cap-am-thanh-loa": "Cáp âm thanh / loa",
  "cap-nguon": "Cáp nguồn",
  "cap-may-in": "Cáp máy in",
  "cap-camera-bnc": "Cáp camera / BNC",
  "cap-sata-hdd": "Cáp SATA / HDD",
  "bo-chuyen": "Hub, Dock & Bộ chuyển đổi",
  "hub-usb": "Hub USB",
  "hub-type-c": "Hub Type-C",
  "hub-kvm": "Hub - KVM",
  "docking-station": "Docking Station",
  "dau-chuyen-hdmi": "Đầu chuyển HDMI",
  "dau-chuyen-vga": "Đầu chuyển VGA",
  "dau-chuyen-usb": "Đầu chuyển USB",
  "dau-chuyen-type-c": "Đầu chuyển Type-C",
  "bo-chuyen-av-sdi-bnc": "Bộ chuyển AV / SDI / BNC",
  "switch-hdmi-vga-usb": "Switch HDMI / VGA / USB",
  "kvm-switch": "KVM Switch",
  "bo-noi-dai-hdmi-usb-vga-av": "Bộ nối dài HDMI / USB / VGA / AV",
  "thiet-bi-mang": "Thiết bị mạng",
  "router-switch-mang": "Router / Switch mạng",
  "wi-fi": "Wi-Fi",
  "dau-mang-rj45": "Đầu mạng RJ45",
  "patch-panel": "Patch Panel",
  "linh-kien-mang": "Linh kiện mạng",
  "cap-mang-cuon": "Cáp mạng cuộn",
  "cap-mang-bam-san": "Cáp mạng bấm sẵn",
  "may-cham-cong": "Máy chấm công",
  "kiem-soat-cua": "Kiểm soát cửa",
  "khoa-cua-thong-minh": "Khóa cửa thông minh",
  camera: "Camera & An ninh",
  "camera-quan-sat": "Camera quan sát",
  "camera-ip": "Camera IP",
  "camera-analog": "Camera Analog",
  "camera-ahd": "Camera AHD",
  "camera-hdcvi": "Camera HDCVI",
  "camera-hanh-trinh": "Camera hành trình",
  webcam: "Webcam",
  "dau-ghi-camera": "Đầu ghi camera",
  "phu-kien-camera": "Phụ kiện camera",
  "dau-bnc": "Đầu BNC",
  "nguon-camera": "Nguồn camera",
  "ban-phim-chuot-gaming": "Bàn phím, Chuột & Gaming",
  "ban-phim": "Bàn phím",
  "ban-phim-co-day": "Bàn phím có dây",
  "ban-phim-khong-day": "Bàn phím không dây",
  "ban-phim-bluetooth": "Bàn phím Bluetooth",
  chuot: "Chuột",
  "chuot-co-day": "Chuột có dây",
  "chuot-khong-day": "Chuột không dây",
  "chuot-bluetooth": "Chuột Bluetooth",
  combo: "Combo bàn phím chuột",
  "lot-chuot": "Lót chuột",
  "tay-cam-choi-game": "Tay cầm chơi game",
  "tai-nghe-gaming": "Tai nghe gaming",
  "ghe-gaming": "Ghế gaming",
  "phu-kien-may-tinh": "Phụ kiện máy tính",
  "phu-kien-dien-thoai": "Phụ kiện điện thoại",
  "am-thanh": "Âm thanh & Micro",
  "luu-tru-doc-the": "Lưu trữ & Đọc thẻ",
  "trinh-chieu-tv": "Thiết bị trình chiếu & TV",
  "san-pham-khac": "Dụng cụ & Thiết bị khác",
});

export function getCategoryDisplayName(slug?: string | null, fallback?: string | null) {
  const normalizedSlug = normalizeCategorySlug(slug);
  return categoryDisplayNames[normalizedSlug] ?? fallback ?? titleFromSlug(normalizedSlug);
}

export function normalizeCategorySlug(value?: string | null) {
  if (!value) return "products";

  const normalized = decodeURIComponent(value)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return categoryAliases[normalized] ?? normalized;
}

export function getCategoryPageHref(slug?: string | null, params?: Record<string, string | number | boolean | undefined | null>) {
  const normalizedSlug = normalizeCategorySlug(slug);
  const searchParams = new URLSearchParams();

  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  return `/${normalizedSlug}${query ? `?${query}` : ""}`;
}

export function getCategoryPageMeta(slug?: string | null): CategoryPageMeta {
  const normalizedSlug = normalizeCategorySlug(slug);
  const exact = metaBySlug.get(normalizedSlug);
  if (exact) {
    return {
      ...exact,
      subcategories: categoryChildrenByParent[normalizedSlug] ?? exact.subcategories,
    };
  }

  const canonicalParentEntry = Object.entries(categoryChildrenByParent).find(([, children]) =>
    children.some((item) => item.slug === normalizedSlug)
  );
  const parent = canonicalParentEntry
    ? metaBySlug.get(canonicalParentEntry[0])
    : categoryPageMetas.find((meta) => meta.subcategories.some((item) => item.slug === normalizedSlug));
  if (parent) {
    const child =
      canonicalParentEntry?.[1].find((item) => item.slug === normalizedSlug) ??
      parent.subcategories.find((item) => item.slug === normalizedSlug);
    const childTitle = child?.name ?? titleFromSlug(normalizedSlug);

    return {
      ...parent,
      slug: normalizedSlug,
      querySlug: normalizedSlug,
      title: childTitle,
      shortTitle: childTitle,
      subcategories: canonicalParentEntry?.[1] ?? parent.subcategories,
      intro: `${childTitle} tại Huy Phát Electronics, lọc nhanh theo thương hiệu, mức giá và nhu cầu sử dụng.`,
    };
  }

  return {
    slug: normalizedSlug,
    querySlug: normalizedSlug,
    title: titleFromSlug(normalizedSlug),
    shortTitle: titleFromSlug(normalizedSlug),
    intro: "Danh mục sản phẩm Huy Phát Electronics, hỗ trợ lọc nhanh theo giá, thương hiệu và nhu cầu.",
    banners: categoryPageMetas[0].banners,
    subcategories: [],
    brands: categoryPageMetas
      .flatMap((meta) => meta.brands)
      .filter((brand, index, list) => brand.slug !== "ugreen" && list.findIndex((item) => item.slug === brand.slug) === index),
    filterGroups: [
      { title: "Nhu cầu", options: ["Văn phòng", "Cửa hàng", "Dự án", "Bán lẻ"] },
      { title: "Hàng hóa", options: ["Sẵn kho", "Hàng mới về", "Giá tốt", "Có VAT"] },
    ],
    buyingNotes: [
      "Chọn đúng mã sản phẩm theo thiết bị đang sử dụng để tránh sai cổng kết nối.",
      "Nếu cần mua số lượng, Huy Phát có thể hỗ trợ báo giá và kiểm tra tồn nhanh.",
    ],
    faqs: [
      {
        question: "Danh mục này có sẵn hàng không?",
        answer: "Trang sẽ ưu tiên hiển thị sản phẩm theo dữ liệu tồn kho hiện tại. Bạn có thể liên hệ để kiểm tra chi nhánh gần nhất.",
      },
    ],
  };
}

function titleFromSlug(slug: string) {
  if (!slug || slug === "products") return "Sản phẩm";

  // Try to find display name first
  if (categoryDisplayNames[slug]) {
    return categoryDisplayNames[slug];
  }

  // Fallback: if not found in displayNames, return generic message
  // This prevents "No Dau" Vietnamese titles from appearing
  return "Danh mục sản phẩm";
}
