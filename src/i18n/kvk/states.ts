import type { LanguageCode } from '../types';

export const KVK_STATE_LABELS: Record<LanguageCode, Record<string, string>> = {
  en: {
    'All States': 'All States', 'Madhya Pradesh': 'Madhya Pradesh', Chhattisgarh: 'Chhattisgarh',
    Bihar: 'Bihar', 'Uttar Pradesh': 'Uttar Pradesh', Punjab: 'Punjab', Haryana: 'Haryana',
    Maharashtra: 'Maharashtra', Rajasthan: 'Rajasthan', Gujarat: 'Gujarat',
    'Tamil Nadu': 'Tamil Nadu', 'West Bengal': 'West Bengal',
  },
  hi: {
    'All States': 'सभी राज्य', 'Madhya Pradesh': 'मध्य प्रदेश', Chhattisgarh: 'छत्तीसगढ़',
    Bihar: 'बिहार', 'Uttar Pradesh': 'उत्तर प्रदेश', Punjab: 'पंजाब', Haryana: 'हरियाणा',
    Maharashtra: 'महाराष्ट्र', Rajasthan: 'राजस्थान', Gujarat: 'गुजरात',
    'Tamil Nadu': 'तमिलनाडु', 'West Bengal': 'पश्चिम बंगाल',
  },
  hinglish: {
    'All States': 'Sabhi Rajya', 'Madhya Pradesh': 'Madhya Pradesh', Chhattisgarh: 'Chhattisgarh',
    Bihar: 'Bihar', 'Uttar Pradesh': 'Uttar Pradesh', Punjab: 'Punjab', Haryana: 'Haryana',
    Maharashtra: 'Maharashtra', Rajasthan: 'Rajasthan', Gujarat: 'Gujarat',
    'Tamil Nadu': 'Tamil Nadu', 'West Bengal': 'West Bengal',
  },
  bi: {
    'All States': 'All States / सभी राज्य', 'Madhya Pradesh': 'Madhya Pradesh / म.प्र.', Chhattisgarh: 'Chhattisgarh / छ.ग.',
    Bihar: 'Bihar / बिहार', 'Uttar Pradesh': 'Uttar Pradesh / उ.प्र.', Punjab: 'Punjab / पंजाब', Haryana: 'Haryana / हरियाणा',
    Maharashtra: 'Maharashtra / महाराष्ट्र', Rajasthan: 'Rajasthan / राजस्थान', Gujarat: 'Gujarat / गुजरात',
    'Tamil Nadu': 'Tamil Nadu / तमिलनाडु', 'West Bengal': 'West Bengal / प.बंगाल',
  },
  mr: {
    'All States': 'सर्व राज्ये', 'Madhya Pradesh': 'मध्य प्रदेश', Chhattisgarh: 'छत्तीसगड',
    Bihar: 'बिहार', 'Uttar Pradesh': 'उत्तर प्रदेश', Punjab: 'पंजाब', Haryana: 'हरियाणा',
    Maharashtra: 'महाराष्ट्र', Rajasthan: 'राजस्थान', Gujarat: 'गुजरात',
    'Tamil Nadu': 'तामिळनाडू', 'West Bengal': 'पश्चिम बंगाल',
  },
  pa: {
    'All States': 'ਸਾਰੇ ਰਾਜ', 'Madhya Pradesh': 'ਮੱਧ ਪ੍ਰਦੇਸ਼', Chhattisgarh: 'ਛੱਤੀਸਗੜ੍ਹ',
    Bihar: 'ਬਿਹਾਰ', 'Uttar Pradesh': 'ਉੱਤਰ ਪ੍ਰਦੇਸ਼', Punjab: 'ਪੰਜਾਬ', Haryana: 'ਹਰਿਆਣਾ',
    Maharashtra: 'ਮਹਾਰਾਸ਼ਟਰ', Rajasthan: 'ਰਾਜਸਥਾਨ', Gujarat: 'ਗੁਜਰਾਤ',
    'Tamil Nadu': 'ਤਮਿਲਨਾਡੂ', 'West Bengal': 'ਪੱਛਮੀ ਬੰਗਾਲ',
  },
  ta: {
    'All States': 'அனைத்து மாநிலங்கள்', 'Madhya Pradesh': 'மத்தியப் பிரதேசம்', Chhattisgarh: 'சத்தீஸ்கர்',
    Bihar: 'பீகார்', 'Uttar Pradesh': 'உத்தரப் பிரதேசம்', Punjab: 'பஞ்சாப்', Haryana: 'ஹரியானா',
    Maharashtra: 'மகாராஷ்டிரா', Rajasthan: 'ராஜஸ்தான்', Gujarat: 'குஜராத்',
    'Tamil Nadu': 'தமிழ்நாடு', 'West Bengal': 'மேற்கு வங்காளம்',
  },
  te: {
    'All States': 'అన్ని రాష్ట్రాలు', 'Madhya Pradesh': 'మధ్యప్రదేశ్', Chhattisgarh: 'ఛత్తీస్‌గఢ్',
    Bihar: 'బీహార్', 'Uttar Pradesh': 'ఉత్తరప్రదేశ్', Punjab: 'పంజాబ్', Haryana: 'హర్యానా',
    Maharashtra: 'మహారాష్ట్ర', Rajasthan: 'రాజస్థాన్', Gujarat: 'గుజరాత్',
    'Tamil Nadu': 'తమిళనాడు', 'West Bengal': 'పశ్చిమ బెంగాల్',
  },
  gu: {
    'All States': 'તમામ રાજ્યો', 'Madhya Pradesh': 'મધ્ય પ્રદેશ', Chhattisgarh: 'છત્તીસગઢ',
    Bihar: 'બિહાર', 'Uttar Pradesh': 'ઉત્તર પ્રદેશ', Punjab: 'પંજાબ', Haryana: 'હરિયાણા',
    Maharashtra: 'મહારાષ્ટ્ર', Rajasthan: 'રાજસ્થાન', Gujarat: 'ગુજરાત',
    'Tamil Nadu': 'તમિલનાડુ', 'West Bengal': 'પશ્ચિમ બંગાળ',
  },
  bn: {
    'All States': 'সকল রাজ্য', 'Madhya Pradesh': 'মধ্যপ্রদেশ', Chhattisgarh: 'ছত্তিশগড়',
    Bihar: 'বিহার', 'Uttar Pradesh': 'উত্তরপ্রদেশ', Punjab: 'পাঞ্জাব', Haryana: 'হরিয়ানা',
    Maharashtra: 'মহারাষ্ট্র', Rajasthan: 'রাজস্থান', Gujarat: 'গুজরাট',
    'Tamil Nadu': 'তামিলনাড়ু', 'West Bengal': 'পশ্চিমবঙ্গ',
  },
};
