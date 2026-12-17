/**
 * 小小自然探險手帳 — 全站設定檔
 *
 * 未來新增課程時：
 * 1. 在 data/lessons/ 底下建立新的課程檔（例如 2027-01-beipu.js）
 * 2. 若是新地點，在下方 locations 陣列補上座標與介紹
 * 3. 在 lessonFiles 陣列加上新課程檔路徑，全站 4 個頁面就會自動更新！
 */

window.ECOLOGY_CONFIG = {
  assetVersion: "20261217-magang",

  // 全班共享雲端英雄榜 API（Google Apps Script Web App URL；留空則使用本機瀏覽器紀錄）
  leaderboardApiUrl: "https://script.google.com/macros/s/AKfycbzjuhwiyp49wgCxkYg0vjWE5Gx3oRItM93lkTsyv1URcZIQWVdN6-yX_c_tW2MEBagVkA/exec",

  site: {
    title: "小小自然探險手帳",
    subtitle: "每月一場戶外生態課，一起記錄我們遇見的台灣自然鄰居",
    badge: "親子・師生自然觀察誌",
    description:
      "這裡收藏了我們每個月走出教室、親近山林與埤塘的觀察足跡。從樹皮上的偽裝高手到水塘裡成群的小蝌蚪，每一次快門都是一堂活生生的自然課。"
  },

  // 每次上課對應一個獨立課程檔（照片也各自對應獨立目錄或獨立 pCloud 相簿）
  lessonFiles: [
    "data/lessons/2024-12-daxi.js",
    "data/lessons/2026-03-zhaomen.js",
    "data/lessons/2026-05-magang.js",
    "data/lessons/2026-07-pinglin.js",
    "data/lessons/2026-09-yzu.js",
    "data/lessons/2026-10-hexing.js",
    "data/lessons/2026-11-taoyuan.js",
    "data/lessons/2026-12-baoshan.js"
  ],

  categories: [
    { id: "insect", label: "昆蟲", icon: "🦋", color: "#D97236", softBg: "#FDF0E7" },
    { id: "spider", label: "蜘蛛", icon: "🕷️", color: "#7B5EA7", softBg: "#F3EEF9" },
    { id: "bird", label: "鳥類", icon: "🐦", color: "#2E86AB", softBg: "#E6F3F9" },
    { id: "fish", label: "魚類", icon: "🐟", color: "#1F7A8C", softBg: "#E5F4F7" },
    { id: "herp", label: "兩棲爬蟲", icon: "🦎", color: "#2D7A5E", softBg: "#E6F4EE" },
    { id: "mammal", label: "哺乳類", icon: "🐿️", color: "#A6633C", softBg: "#F9EFE8" },
    { id: "plant", label: "植物", icon: "🌿", color: "#4A7C3F", softBg: "#ECF5E9" },
    { id: "fungi", label: "真菌", icon: "🍄", color: "#8C5E3C", softBg: "#F6EFE9" },
    { id: "invertebrate", label: "其他無脊椎", icon: "🪱", color: "#5C6F7E", softBg: "#EEF2F5" }
  ],

  originStatuses: {
    endemic: {
      label: "台灣特有種",
      short: "特有種",
      desc: "全世界只有在台灣才看得到的珍貴物種",
      className: "origin-endemic"
    },
    native: {
      label: "台灣原生種",
      short: "原生種",
      desc: "自然演化分布於台灣的在地物種",
      className: "origin-native"
    },
    invasive: {
      label: "外來入侵種",
      short: "外來入侵種",
      desc: "人為引入並在野外擴散、可能影響本土生態的物種",
      className: "origin-invasive"
    },
    cultivated: {
      label: "栽培／馴養",
      short: "栽培馴養",
      desc: "人類栽種的農作觀賞植物或校園水池馴養水禽",
      className: "origin-cultivated"
    }
  },

  locations: [
    {
      id: "baoshan-little-west-lake",
      name: "寶山小西湖",
      alias: "油田村生態農塘",
      region: "新竹縣寶山鄉",
      address: "新竹縣寶山鄉油田村（五仙路二段 288 巷周邊）",
      lat: 24.71309,
      lng: 121.01312,
      elevation: "約 110 公尺（低海拔丘陵）",
      habitats: ["埤塘濕地", "低海拔林緣", "果園與步道"],
      description:
        "原為農村蓄水灌溉的大埤塘，轉型為結合生態與休憩的環湖步道。湖畔有平緩木棧道、拱橋與桂花、樟樹及柑橘果園交織，水域與林緣微棲地豐富，非常適合國小生近距離觀察水生、樹棲與草叢生物。",
      tips: "草木茂密處常有蚊蟲與小黑蚊，建議穿著長袖長褲；觀察水域蝌蚪與樹皮蜘蛛時，記得放輕腳步、不驚擾牠們喔！"
    },
    {
      id: "taoyuan-confucius-temple",
      name: "桃園孔廟（虎頭山麓）",
      alias: "虎頭山公園・奧爾森林學堂周邊",
      region: "桃園市桃園區",
      address: "桃園市桃園區公園路 42 號（虎頭山風景區山麓）",
      lat: 25.00099,
      lng: 121.32762,
      elevation: "約 160 公尺（低海拔次生林）",
      habitats: ["低海拔次生林", "林蔭木棧道", "蝴蝶食草園"],
      description:
        "坐落於桃園虎頭山半山腰，與桃園忠烈祠暨神社文化園區及奧爾森林學堂相鄰。周邊保有豐富茂密的低海拔闊葉林與蝴蝶食草植物，步道欄杆、落葉層與林緣處處藏著令人驚豔的昆蟲、蜘蛛、蝸牛與蛙類生態。",
      tips: "林間步道陰涼潮濕，雨後地面較滑請穿防滑運動鞋；欄杆上常出現毒蛾幼蟲，記得用眼睛欣賞、不徒手觸摸毛毛蟲喔！"
    },
    {
      id: "yuan-ze-university",
      name: "元智大學（戲綠溏校園）",
      alias: "水生植物種原方舟・戲綠溏生態池",
      region: "桃園市中壢區",
      address: "桃園市中壢區遠東路 135 號",
      lat: 24.96861,
      lng: 121.26611,
      elevation: "約 135 公尺（都市綠意校園）",
      habitats: ["水生植物復育池", "校園老樹林蔭", "大片綠草坪"],
      description:
        "元智大學校園綠覆率高，擁有知名的「戲綠溏」生態池，並積極推動「水生植物種原方舟」復育計畫，成功保育台灣萍蓬草等 33 種珍貴瀕危水生植物。開闊草坪與老樹林蔭也吸引黃頭鷺、黑冠麻鷺、五色鳥、赤腹松鼠與豐富昆蟲棲息。",
      tips: "在戲綠溏欣賞台灣萍蓬草、原生斑龜與水禽時，請勿攀折水生植物，也不要餵食麵包或人類零食給鵝鴨與松鼠喔！"
    },
    {
      id: "pinglin-dalin-bridge",
      name: "坪林大林橋（北勢溪）",
      alias: "𩻸魚堀溪・坪林觀魚步道周邊",
      region: "新北市坪林區",
      address: "新北市坪林區大林里（大林橋・北勢溪與𩻸魚堀溪匯流周邊）",
      lat: 24.93223,
      lng: 121.70488,
      elevation: "約 215 公尺（翡翠水庫上游山區溪谷）",
      habitats: ["清澈山區溪流", "溪畔闊葉林緣", "觀魚步道與茶園"],
      description:
        "位於新北市坪林區翡翠水庫上游集水區，串聯北勢溪、𩻸魚堀溪與平緩宜人的觀魚步道。這裡長年推動封溪護魚，清澈溪石間常可見台灣特有種短腹幽蟌翩翩起舞、水同木垂掛滿樹幹生果；同時也是認識溪流外來入侵魚種（如珍珠石斑、外來慈鯛）與水質保育的最佳天然教室。",
      tips: "夏季親水觀察時務必留意山區午後雷陣雨與溪水暴漲，穿著防滑溯溪鞋並由大人全程陪伴；切記不可任意放生外來魚蝦，也請勿徒手觸摸非洲大蝸牛與蜂類喔！"
    },
    {
      id: "hexing-station",
      name: "合興車站（內灣線）",
      alias: "愛情火車站・十分寮木造老車站",
      region: "新竹縣橫山鄉",
      address: "新竹縣橫山鄉力行村中山街一段 17 號（台鐵內灣線）",
      lat: 24.7164,
      lng: 121.155,
      elevation: "約 230 公尺（內灣線客家山城丘陵）",
      habitats: ["懷舊鐵道綠帶", "山城竹林與老樹", "林緣野草與農園"],
      description:
        "台鐵內灣線唯一保留下來的古樸木造車站，也是全台罕見的「折返式車站」，因動人故事而被譽為愛情火車站。走出懷舊月台，周邊環繞著茂密竹林、樟樹、龍眼樹與野薑花草坡，藏著斯文豪氏攀蜥、大竹緣椿象家族、人面蜘蛛夫妻檔、重陽木錦斑蛾與木賊草等超級豐富的山城生態！",
      tips: "步道旁的竹林與草叢常有長腳蜂築巢與滿身尖刺的「鳥不踏」，行走時請專心看路、不任意伸手亂扶樹幹或撥動草葉；經過林間大張的人面蜘蛛金絲網記得彎腰繞過喔！"
    },
    {
      id: "daxi-touliao",
      name: "大溪頭寮（北橫之驛周邊）",
      alias: "頭寮生態步道・草嶺溪林道",
      region: "桃園市大溪區",
      address: "桃園市大溪區復興路一段 896 號周邊（北橫之驛・頭寮生態步道）",
      lat: 24.843,
      lng: 121.295,
      elevation: "約 230 公尺（北橫起點低海拔山林）",
      habitats: ["草嶺溪畔步道", "潮濕林底與落葉層", "低海拔闊葉林緣"],
      description:
        "位在北橫公路起點「北橫之驛」與頭寮生態步道周邊，沿著清澈草嶺溪與茂密綠樹展開平緩宜人的山林小徑。潮濕陰涼的石縫、落葉堆與草叢間藏著周氏樹蛙、林底駝螽（灶馬）、大型環毛蚓、多孔菌與人面蜘蛛等豐富微棲地生態，四季皆適合親子漫步觀察。",
      tips: "山林步道潮濕處青苔較滑請穿防滑運動鞋；觀察青蛙與蚯蚓時記得手背先沾濕、輕柔對待並原地放回，也切勿隨意採食野生菇類喔！"
    },
    {
      id: "zhaomen-mountain",
      name: "照門山（九芎湖步道）",
      alias: "照門休閒農業區・九福／觀南／霽月步道",
      region: "新竹縣新埔鎮",
      address: "新竹縣新埔鎮照門里九芎湖（竹 15 鄉道・九福路周邊）",
      lat: 24.8595,
      lng: 121.0975,
      elevation: "約 245 公尺（低海拔丘陵與農塘步道）",
      habitats: ["九芎相思丘陵林", "農塘與客家果園", "陽光林緣與藤架"],
      description:
        "位於新竹新埔東北郊的客家庄「九芎湖」休閒農業區，因早年滿山遍野的九芎樹與錯落農塘（湖窩）而得名。串聯九福、觀南與霽月三條平緩環狀步道，沿途可見閃耀純金光芒的金盾龜金花蟲、台灣特有變種愛玉子、九芎五瓣蒴果、山桂花白珍珠果實與豐富昆蟲生態，非常適合親子健行。",
      tips: "步道沿線農園與草叢生態豐富，請遵守「不隨意摘採野外不認識的果實」原則；觀察椿象卵塊與小型蜘蛛時輕柔愛護，讓牠們留在原地繼續成長喔！"
    },
    {
      id: "magang-intertidal",
      name: "馬崗潮間帶（東北角）",
      alias: "台灣極東漁村・馬崗海蝕平台",
      region: "新北市貢寮區",
      address: "新北市貢寮區福連里馬崗街（馬崗漁港・三貂角燈塔下方海岸）",
      lat: 25.0155,
      lng: 122.0012,
      elevation: "海拔 0 公尺（東北角海岸海蝕平台）",
      habitats: ["海蝕平台潮池", "礁岩潮間帶", "春末綠藻地毯"],
      description:
        "座落於台灣本島最東端的三貂角山腳下，擁有全台規模最壯觀的平坦海蝕平台。受溫暖黑潮支流滋養，退潮後滿布清澈潮池與礁岩縫隙，春天時更鋪滿翠綠石蓴與海葡萄，藏著藍指海星、黑海參、螺貝與寄居蟹，是最迷人的天然海洋教室。",
      tips: "海蝕平台長滿青苔與石蓴非常濕滑，務必穿著防滑鞋並戴手套保護雙手；觀察海星、海參等海洋生物時請遵守「不離水、不帶走」，並隨時留意漲潮時間與海象安全！"
    }
  ]
};

// 全域課程登錄陣列（各獨立課程檔會將資料推入此陣列）
window.ECOLOGY_LESSONS = [];
