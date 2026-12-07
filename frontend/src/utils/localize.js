const SAMPLE_TRANSLATIONS = {
  // Sample Project Titles
  'Smart Campus Navigator (Romklao)': {
    th: 'ระบบนำทางวิทยาเขตอัจฉริยะ (ร่มเกล้า)',
    zh: '智慧校园导航系统（隆告校区）',
  },
  'AI Lecture Note Summarizer': {
    th: 'ระบบสรุปเลกเชอร์อัจฉริยะด้วย AI',
    zh: 'AI 课堂笔记智能摘要助手',
  },
  'Green KBU Waste Tracker': {
    th: 'ระบบติดตามการรีไซเคิล KBU สีเขียว',
    zh: '绿色 KBU 校园环保回收追踪系统',
  },
  'KBU Esports Tournament Hub': {
    th: 'ศูนย์กลางการแข่งขันอีสปอร์ต KBU',
    zh: 'KBU 校园电竞赛事中心',
  },
  // Categories
  'Software Development': { th: 'การพัฒนาซอฟต์แวร์', zh: '软件开发' },
  'AI & Data Science': { th: 'AI และวิทยาการข้อมูล', zh: '人工智能与数据科学' },
  'Campus Innovation': { th: 'นวัตกรรมในรั้วมหาวิทยาลัย', zh: '校园创新' },
  'Business & Entrepreneurship': { th: 'ธุรกิจและผู้ประกอบการ', zh: '商业与创业' },
  'Design & Media': { th: 'การออกแบบและสื่อ', zh: '设计与媒体' },
  // Statuses
  Open: { th: 'เปิดรับสมัคร', zh: '招募中' },
  'Almost Full': { th: 'ใกล้เต็มแล้ว', zh: '即将满员' },
  Full: { th: 'เต็มแล้ว', zh: '已满员' },
  Closed: { th: 'ปิดรับสมัคร', zh: '已关闭' },
  Completed: { th: 'เสร็จสมบูรณ์', zh: '已完成' },
  'Pending Approval': { th: 'รออนุมัติ', zh: '待审核' },
  Draft: { th: 'ฉบับร่าง', zh: '草稿' },
  // Experience Levels
  Beginner: { th: 'เริ่มต้น', zh: '初级' },
  Intermediate: { th: 'ปานกลาง', zh: '中级' },
  Advanced: { th: 'ขั้นสูง', zh: '高级' },
};

export function getLocalizedText(value, lang = 'en') {
  const shortLang = (lang || 'en').slice(0, 2);
  if (!value) return '';

  // Support structured backend object: { en: "...", th: "...", zh: "..." }
  if (typeof value === 'object') {
    if (value[shortLang]) return value[shortLang];
    return shortLang === 'zh'
      ? `${value.en || ''}（待翻译）`
      : value.en || Object.values(value)[0] || '';
  }

  // Support string lookup for platform-owned labels & seeded sample content
  if (shortLang !== 'en' && SAMPLE_TRANSLATIONS[value]?.[shortLang]) {
    return SAMPLE_TRANSLATIONS[value][shortLang];
  }
  return value;
}
