export const heroes = [
  {
    id: "ignar", name: "Ignar", title: "Kẻ Mang Lửa", element: "Hỏa", rarity: "SSS",
    symbol: "🔥", asset: "./assets/heroes/ignar-redesign.webp", color: "#f0783f", role: "Đấu sĩ", level: 1, stars: 5,
    power: 920, hp: 1200, attack: 145, defense: 82,
    description: "Chiến binh hỏa diễm thức tỉnh từ tàn tích cổ đại. Ignar áp sát đối thủ và thiêu rụi chiến trường bằng sức mạnh bùng nổ.",
    skill: "Hỏa Long Trảm", skillDescription: "Tung một nhát chém rực lửa gây sát thương lớn."
  },
  {
    id: "voltar", name: "Voltar", title: "Cuồng Lôi", element: "Lôi", rarity: "SSS",
    symbol: "⚡", color: "#e9ca57", role: "Sát thủ", level: 1, stars: 5,
    power: 890, hp: 930, attack: 180, defense: 55,
    description: "Bậc thầy tốc độ điều khiển sấm sét. Voltar kết thúc trận đấu trước khi kẻ địch kịp phản ứng.",
    skill: "Lôi Ảnh Kích", skillDescription: "Lao tới như tia chớp và đánh trúng mục tiêu."
  },
  {
    id: "frostia", name: "Frostia", title: "Nữ Hoàng Băng", element: "Băng", rarity: "SS",
    symbol: "❄️", color: "#7dd9f2", role: "Pháp sư", level: 1, stars: 5,
    power: 810, hp: 900, attack: 165, defense: 62,
    description: "Pháp sư phương Bắc với quyền năng đóng băng cả một vùng chiến trường.",
    skill: "Băng Tinh Vũ", skillDescription: "Triệu hồi tinh thể băng gây sát thương diện rộng."
  },
  {
    id: "morthex", name: "Morthex", title: "Chúa Tể Bóng Đêm", element: "Bóng tối", rarity: "SSS",
    symbol: "☠️", color: "#ae83e8", role: "Pháp sư", level: 1, stars: 5,
    power: 950, hp: 1050, attack: 175, defense: 70,
    description: "Kẻ thống trị cấm thuật, hấp thụ sinh lực của đối thủ để duy trì sự bất tử.",
    skill: "Hắc Ám Thôn Phệ", skillDescription: "Giải phóng ma lực bóng tối và hồi phục một phần sinh lực."
  },
  {
    id: "aegiron", name: "Aegiron", title: "Thành Lũy Bất Diệt", element: "Kim loại", rarity: "S",
    symbol: "🛡️", color: "#a9aab8", role: "Đỡ đòn", level: 1, stars: 5,
    power: 760, hp: 1550, attack: 100, defense: 145,
    description: "Vị hộ vệ kiên định mang trên mình lời thề bảo vệ vương quốc.",
    skill: "Thần Thuẫn", skillDescription: "Dựng khiên năng lượng, giảm sát thương nhận vào."
  },
  {
    id: "sylvara", name: "Sylvara", title: "Linh Hồn Rừng Xanh", element: "Thiên nhiên", rarity: "SS",
    symbol: "🌿", color: "#75c98a", role: "Hỗ trợ", level: 1, stars: 5,
    power: 800, hp: 1020, attack: 125, defense: 78,
    description: "Người bảo hộ khu rừng cổ, chữa lành đồng minh bằng sức sống của thiên nhiên.",
    skill: "Mạch Sống Cổ Thụ", skillDescription: "Hồi phục sinh lực và tiếp thêm năng lượng."
  },
  {
    id: "drakmor", name: "Drakmor", title: "Long Vương Hủy Diệt", element: "Rồng", rarity: "UR",
    symbol: "🐉", color: "#d45c5b", role: "Đấu sĩ", level: 1, stars: 5,
    power: 1100, hp: 1450, attack: 205, defense: 105,
    description: "Hậu duệ long tộc mang sức mạnh nguyên thủy có thể xé toạc bầu trời.",
    skill: "Long Viêm Diệt Thế", skillDescription: "Phóng ra luồng long viêm cực mạnh."
  },
  {
    id: "lumiera", name: "Lumiera", title: "Ánh Sáng Bình Minh", element: "Ánh sáng", rarity: "UR",
    symbol: "✨", color: "#f0d58c", role: "Hỗ trợ", level: 1, stars: 5,
    power: 1080, hp: 1120, attack: 170, defense: 88,
    description: "Thiên sứ canh giữ bình minh, thanh tẩy bóng tối và bảo vệ những người yếu thế.",
    skill: "Thánh Quang Phán Quyết", skillDescription: "Giáng thánh quang gây sát thương và hồi máu."
  }
];

export const getHero = (id) => heroes.find((hero) => hero.id === id) ?? heroes[0];
