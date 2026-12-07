import { useTranslation } from 'react-i18next';

export default function LanguageSelector() {
  const { i18n } = useTranslation();

  const handleChange = (e) => {
    const lang = e.target.value;
    i18n.changeLanguage(lang);
    localStorage.setItem('sc_lang', lang);
  };

  return (
    <select
      aria-label="Select language"
      className="select"
      style={{ width: 'auto', padding: '6px 10px' }}
      value={i18n.language}
      onChange={handleChange}
    >
      <option value="en">English</option>
      <option value="th">ไทย</option>
      <option value="zh">简体中文</option>
    </select>
  );
}
