import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Sprout,
  Radar,
  ArrowRight,
  Droplets,
  AlertTriangle,
  Award,
  CloudOff,
  CheckCircle2,
  Satellite,
  ShieldCheck,
  Clock,
  Pin,
  X,
  Loader2,
  Mic,
  MicOff,
} from 'lucide-react';
import { useAppMode } from '../context/ModeContext';
import { useActiveLocation } from '../context/LocationContext';
import { useLanguage } from '../context/LanguageContext';
import {
  POPULAR_INDIA_LOCATIONS,
  isCoordinateLabel,
  searchIndiaLocations,
  type GeocodedPlace,
} from '../services/geocodeService';

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<GeocodedPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const debounceRef = useRef<number | null>(null);

  const navigate = useNavigate();
  const { isFarmer, setMode } = useAppMode();
  const { t, meta, language } = useLanguage();
  const { recentSearches, addRecentSearch, removeRecentSearch, clearRecentSearches } =
    useActiveLocation();
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleKrishiVaani = () => {
    setVoiceNote(null);
    if (voiceListening) {
      recognitionRef.current?.stop();
      setVoiceListening(false);
      return;
    }

    type SpeechRecognitionLike = {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: ((ev: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      const unsupportedByLang: Record<string, string> = {
        hi: 'इस ब्राउज़र में माइक वॉइस सपोर्ट उपलब्ध नहीं है — कृपया Google Chrome उपयोग करें या Crop Doctor में टाइप करें।',
        hinglish: 'Is browser mein mic voice support nahi hai — Chrome use karein ya Crop Doctor mein type karein.',
        bi: 'Voice not supported here / इस ब्राउज़र में माइक वॉइस सपोर्ट नहीं है — कृपया Chrome उपयोग करें।',
        mr: 'या ब्राउझरमध्ये माइक व्हॉइस सपोर्ट नाही — कृपया Chrome वापरा किंवा पीक डॉक्टरमध्ये टाइप करा.',
        pa: 'ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਮਾਈਕ ਸਪੋਰਟ ਨਹੀਂ ਹੈ — ਕਿਰਪਾ ਕਰਕੇ Chrome ਵਰਤੋ ਜਾਂ ਫ਼ਸਲ ਡਾਕਟਰ ਵਿੱਚ ਟਾਈਪ ਕਰੋ।',
        ta: 'இந்த உலாவியில் குரல் பதிவு ஆதரவு இல்லை — Chrome பயன்படுத்தவும் அல்லது பயிர் மருத்துவத்தில் தட்டச்சு செய்யவும்.',
        te: 'ఈ బ్రౌజర్‌లో వాయిస్ సపోర్ట్ లేదు — Chrome వాడండి లేదా పంట డాక్టర్‌లో టైప్ చేయండి.',
        bn: 'এই ব্রাউজারে মাইক ভয়েস সাপোর্ট নেই — অনুগ্রহ করে Chrome ব্যবহার করুন বা ফসল ডাক্তারে লিখুন।',
        gu: 'આ બ્રાઉઝરમાં માઇક વૉઇસ સપોર્ટ નથી — કૃપા કરીને Chrome વાપરો અથવા પાક ડોક્ટરમાં લખો.',
      };
      setVoiceNote(
        unsupportedByLang[language] ??
          'Voice recognition is not supported in this browser — please use Chrome or type your question in Crop Doctor.'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      const speechLocaleByLang: Record<string, string> = {
        hi: 'hi-IN',
        hinglish: 'hi-IN',
        bi: 'hi-IN',
        mr: 'mr-IN',
        pa: 'pa-IN',
        ta: 'ta-IN',
        te: 'te-IN',
        bn: 'bn-IN',
        gu: 'gu-IN',
        en: 'en-IN',
      };
      rec.lang = speechLocaleByLang[language] ?? meta.speechLocale ?? 'hi-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      recognitionRef.current = rec;
      setVoiceListening(true);

      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
        setVoiceListening(false);
        if (transcript) {
          setMode('farmer');
          navigate(`/doctor?q=${encodeURIComponent(transcript)}`);
        } else {
          setVoiceNote(
            language === 'hi'
              ? 'आवाज़ साफ़ सुनाई नहीं दी। कृपया फिर से बोलें।'
              : language === 'hinglish'
                ? 'Aawaz saaf nahi mili. Kripya mic daba kar dobara bolein.'
                : 'No speech detected. Please tap the mic and speak again.'
          );
        }
      };
      rec.onerror = (event) => {
        setVoiceListening(false);
        if (event.error === 'not-allowed') {
          const deniedByLang: Record<string, string> = {
            hi: 'माइक बंद है — ऊपर एड्रेस बार के लॉक/माइक आइकन पर क्लिक करके Microphone Allow करें और फिर कोशिश करें।',
            hinglish: 'Mic blocked hai — upar browser address bar ke lock/mic icon par click karke Microphone Allow karein aur dobara try karein.',
            bi: 'Mic blocked / माइक बंद है — Address bar ke lock/mic icon par click karke Microphone Allow karein.',
            mr: 'माइक ब्लॉक आहे — वरच्या अ‍ॅड्रेस बारमधील लॉक/माइक आयकॉनवर क्लिक करून Microphone Allow करा.',
            pa: 'ਮਾਈਕ ਬਲਾਕ ਹੈ — ਉੱਪਰ ਐਡਰੈੱਸ ਬਾਰ ਵਿੱਚ ਲਾਕ/ਮਾਈਕ ਆਈਕਨ ਤੇ ਕਲਿੱਕ ਕਰਕੇ Microphone Allow ਕਰੋ।',
            ta: 'மைக் அனுமதி மறுக்கப்பட்டுள்ளது — முகவரிப் பட்டியில் உள்ள பூட்டு/மைக் ஐகானில் Microphone Allow செய்யவும்.',
            te: 'మైక్ బ్లాక్ చేయబడింది — అడ్రస్ బార్‌లోని లాక్/మైక్ ఐకాన్ క్లిక్ చేసి Microphone Allow చేయండి.',
            bn: 'মাইক ব্লক করা আছে — উপরের অ্যাড্রেস বারের লক/মাইক আইকনে ক্লিক করে Microphone Allow করুন।',
            gu: 'માઇક બ્લોક છે — ઉપર એડ્રેસ બારના લોક/માઇક આઇકોન પર ક્લિક કરીને Microphone Allow કરો.',
          };
          setVoiceNote(
            deniedByLang[language] ??
              'Microphone blocked — click the lock/mic icon in your browser address bar, allow Microphone, and try again.'
          );
        } else {
          setVoiceNote(
            language === 'hi'
              ? 'आवाज़ साफ़ रिकॉर्ड नहीं हुई। कृपया दोबारा बोलें या Crop Doctor में लिखें।'
              : language === 'hinglish'
                ? 'Aawaz saaf record nahi hui. Dobara bolein ya Crop Doctor mein type karein.'
                : 'Could not capture voice clearly. Please try again or type in Crop Doctor.'
          );
        }
      };
      rec.onend = () => {
        setVoiceListening(false);
      };
      rec.start();
    } catch {
      setVoiceListening(false);
      setVoiceNote('Could not start microphone. Please type your question in Crop Doctor.');
    }
  };

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!showDropdown || trimmed.length < 2) return;

    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      void (async () => {
        setSearching(true);
        const matches = await searchIndiaLocations(trimmed);
        setResults(matches);
        setSearching(false);
      })();
    }, 300);

    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    };
  }, [searchQuery, showDropdown]);

  const displayedResults =
    searchQuery.trim().length < 2 ? POPULAR_INDIA_LOCATIONS : results;

  const handleChoosePlace = (place: GeocodedPlace) => {
    setShowDropdown(false);
    if (!isCoordinateLabel(place.name)) {
      addRecentSearch({
        name: place.name,
        state: place.state,
        district: place.district,
        lat: place.lat,
        lng: place.lon,
      });
    }
    navigate(
      `/map?q=${encodeURIComponent(place.name)}&lat=${place.lat.toFixed(4)}&lon=${place.lon.toFixed(4)}`
    );
  };

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      navigate('/map');
      return;
    }
    setSearching(true);
    setSearchError(null);
    const matches = await searchIndiaLocations(trimmed);
    setSearching(false);
    if (matches.length > 0) {
      handleChoosePlace(matches[0]);
      return;
    }
    setSearchError(
      `No Indian location found matching "${trimmed}". Check the city/state spelling or try a 6-digit pincode.`
    );
  };

  const handleQuickCity = (name: string, lat: number, lon: number, state = 'India') => {
    addRecentSearch({ name, state, lat, lng: lon });
    navigate(
      `/map?q=${encodeURIComponent(name)}&lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`
    );
  };

  const enterFarmerMode = () => {
    setMode('farmer');
    navigate('/map');
  };

  const enterScientistMode = () => {
    setMode('scientist');
    navigate('/map');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10">
      {/* Editorial Hero Section */}
      <section className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 shadow-sm md:p-12 dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#0F2A4A]/15 bg-[#0F2A4A]/5 px-3.5 py-1.5 text-xs font-semibold text-[#0F2A4A] dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]">
            <Satellite className="h-3.5 w-3.5" />
            <span>{t('homeBadge')}</span>
          </div>

          <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight text-[#0F172A] sm:text-4xl md:text-5xl dark:text-[#F1F5F9]">
            {t('homeHeroTitle')}
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#475569] dark:text-[#94A3B8]">
            {t('homeHeroSubtitle')}
          </p>

          {/* All-India 300ms Debounced Autocomplete Search Bar */}
          <div className="relative mx-auto mt-8 max-w-2xl text-left">
            <form onSubmit={(e) => void handleSearch(e)} className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-[#94A3B8]" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => {
                    if (results.length === 0) setResults(POPULAR_INDIA_LOCATIONS);
                    setShowDropdown(true);
                  }}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchError(null);
                    setShowDropdown(true);
                  }}
                  placeholder={t('homeSearchPlaceholder')}
                  aria-label={t('homeSearchPlaceholder')}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] py-3.5 pl-10 pr-4 text-sm text-[#0F172A] placeholder-[#64748B] transition focus:border-[#15803D] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] dark:focus:border-[#22C55E]"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#166534] disabled:opacity-60 dark:bg-[#22C55E] dark:text-[#0B1120] dark:hover:bg-[#16A34A]"
              >
                {searching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>{t('homeInspectBtn')}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {searchError && (
              <p className="mt-2 rounded-lg border border-[#D97706]/35 bg-[#FFFBEB] px-3 py-1.5 text-xs font-semibold text-[#B45309] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/50 dark:text-[#FCD34D]">
                {searchError}
              </p>
            )}

            {/* Krishi Vaani Voice-First Button (Farmer Mode) */}
            {isFarmer && (
              <div className="mt-3 flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleKrishiVaani}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-extrabold shadow-sm transition ${
                    voiceListening
                      ? 'animate-pulse border-[#DC2626] bg-[#DC2626] text-white'
                      : 'border-[#15803D]/35 bg-[#F0FDF4] text-[#15803D] hover:bg-[#15803D] hover:text-white dark:border-[#22C55E]/40 dark:bg-[#052E16]/60 dark:text-[#86EFAC] dark:hover:bg-[#22C55E] dark:hover:text-[#0B1120]'
                  }`}
                >
                  {voiceListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  <span>
                    {voiceListening
                      ? ({
                          en: 'Listening… speak now (tap to stop)',
                          hi: 'सुन रहे हैं... अब बोलें (रोकने के लिए दबाएँ)',
                          hinglish: 'Sun rahe hain... boliye (rokne ke liye dabayein)',
                          bi: 'Listening / सुन रहे हैं... बोलें (tap to stop)',
                          mr: 'ऐकत आहोत... आता बोला (थांबण्यासाठी दाबा)',
                          pa: 'ਸੁਣ ਰਹੇ ਹਾਂ... ਹੁਣ ਬੋਲੋ (ਰੋਕਣ ਲਈ ਦਬਾਓ)',
                          ta: 'கேட்கிறோம்... இப்போது பேசுங்கள் (நிறுத்த அழுத்தவும்)',
                          te: 'వింటున్నాము... ఇప్పుడు మాట్లాడండి (ఆపడానికి నొక్కండి)',
                          bn: 'শুনছি... এখন বলুন (থামাতে চাপুন)',
                          gu: 'સાંભળી રહ્યા છીએ... હવે બોલો (રોકવા દબાવો)',
                        }[language] ?? 'Listening… speak now (tap to stop)')
                      : ({
                          en: 'Krishi Vaani (Ask by Voice)',
                          hi: 'कृषि वाणी (बोलकर पूछें)',
                          hinglish: 'Krishi Vaani (Bolkar Poochein)',
                          bi: 'Krishi Vaani / कृषि वाणी (बोलकर पूछें)',
                          mr: 'कृषी वाणी (बोलून विचारा)',
                          pa: 'ਕ੍ਰਿਸ਼ੀ ਵਾਣੀ (ਬੋਲ ਕੇ ਪੁੱਛੋ)',
                          ta: 'கிருஷி வாணி (பேசி கேளுங்கள்)',
                          te: 'కృషి వాణి (మాట్లాడి అడగండి)',
                          bn: 'কৃষি বাণী (বলে জিজ্ঞাসা করুন)',
                          gu: 'કૃષિ વાણી (બોલીને પૂછો)',
                        }[language] ?? 'Krishi Vaani (Ask by Voice)')}
                  </span>
                </button>
                {voiceNote && (
                  <p className="max-w-lg text-center text-[11px] font-semibold text-[#B45309] dark:text-[#FCD34D]">
                    {voiceNote}
                  </p>
                )}
              </div>
            )}

            {showDropdown && displayedResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-[900] mt-2 max-h-72 overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-2 shadow-xl dark:border-[#1E293B] dark:bg-[#111827]">
                <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                  <span>India Geocoder</span>
                  <button
                    type="button"
                    onClick={() => setShowDropdown(false)}
                    className="text-[#0F2A4A] hover:underline dark:text-[#38BDF8]"
                  >
                    {t('close')}
                  </button>
                </div>
                {displayedResults.map((place) => (
                  <button
                    key={`${place.name}-${place.lat}-${place.lon}`}
                    type="button"
                    onClick={() => handleChoosePlace(place)}
                    className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left transition hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
                  >
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D] dark:text-[#22C55E]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {place.name}
                      </p>
                      <p className="truncate text-xs text-[#475569] dark:text-[#94A3B8]">
                        {place.displayName}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Recent Searches & Pinned Farm Strip */}
          {recentSearches.length > 0 && (
            <div className="mx-auto mt-4 flex max-w-2xl flex-wrap items-center justify-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-[#0F2A4A] dark:text-[#38BDF8]">
                <Clock className="h-3.5 w-3.5 text-[#15803D] dark:text-[#22C55E]" />
                {t('homeRecent')}
              </span>
              {recentSearches.map((item) => (
                <div
                  key={item.id}
                  className={`inline-flex items-center gap-1 rounded-full border pl-2.5 pr-1 py-0.5 font-medium transition ${
                    item.pinned
                      ? 'border-[#15803D]/40 bg-[#F0FDF4] text-[#15803D] dark:border-[#22C55E]/40 dark:bg-[#052E16]/60 dark:text-[#86EFAC]'
                      : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] hover:border-[#0F2A4A]/35 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#E2E8F0]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleQuickCity(item.name, item.lat, item.lng, item.state)}
                    className="inline-flex items-center gap-1 py-0.5"
                    title={`${item.name}, ${item.state}`}
                  >
                    {item.pinned && <Pin className="h-3 w-3 fill-current" />}
                    <span>{item.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRecentSearch(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="rounded-full p-0.5 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              {recentSearches.some((item) => !item.pinned) && (
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="text-[11px] font-semibold text-[#475569] underline-offset-2 hover:text-[#DC2626] hover:underline dark:text-[#94A3B8]"
                >
                  {t('homeClear')}
                </button>
              )}
            </div>
          )}

          {/* Popular Indian Agri Hubs */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="font-medium text-[#475569] dark:text-[#94A3B8]">{t('homeQuickJump')}</span>
            {POPULAR_INDIA_LOCATIONS.slice(0, 5).map((city) => (
              <button
                key={city.name}
                type="button"
                onClick={() => handleQuickCity(city.name, city.lat, city.lon, city.state)}
                className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 font-medium text-[#0F172A] transition hover:border-[#15803D]/40 hover:bg-[#15803D]/5 hover:text-[#15803D] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1] dark:hover:border-[#22C55E]/40 dark:hover:text-[#22C55E]"
              >
                <MapPin className="h-3 w-3 text-[#15803D] dark:text-[#22C55E]" />
                {city.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Two Role Entry Cards */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <button
          type="button"
          onClick={enterFarmerMode}
          className="group flex flex-col items-start justify-between rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 text-left shadow-sm transition hover:border-[#15803D] hover:shadow-md dark:border-[#1E293B] dark:bg-[#111827] dark:hover:border-[#22C55E]"
        >
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#15803D]/10 text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#22C55E]">
              <Sprout className="h-6 w-6" />
            </div>
            <span className="mt-4 inline-block rounded-md bg-[#15803D]/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#22C55E]">
              {t('homeFarmerBadge')}
            </span>
            <h2 className="mt-2 text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {t('homeFarmerTitle')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              {t('homeFarmerDesc')}
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-[#22C55E]" />
                {t('weatherCardTitle')} &amp; {t('rain48hTitle')}
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-[#22C55E]" />
                {t('irrigateCardTitle')} &amp; {t('weekPlanTitle')}
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-[#22C55E]" />
                {t('khasraCardTitle')}
              </li>
            </ul>
          </div>
          <span className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-bold text-white transition group-hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#0B1120]">
            {t('homeFarmerCta')}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={enterScientistMode}
          className="group flex flex-col items-start justify-between rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 text-left shadow-sm transition hover:border-[#0F2A4A] hover:shadow-md dark:border-[#1E293B] dark:bg-[#111827] dark:hover:border-[#38BDF8]"
        >
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F2A4A]/10 text-[#0F2A4A] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]">
              <Radar className="h-6 w-6" />
            </div>
            <span className="mt-4 inline-block rounded-md bg-[#0F2A4A]/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#0F2A4A] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]">
              {t('homeScientistBadge')}
            </span>
            <h2 className="mt-2 text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {t('homeScientistTitle')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              {t('homeScientistDesc')}
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#0F2A4A] dark:text-[#38BDF8]" />
                {t('sarPhysicsTitle')}
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#0F2A4A] dark:text-[#38BDF8]" />
                {t('measureAreaLabel')} (ha / {t('acres')})
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#0F2A4A] dark:text-[#38BDF8]" />
                {t('cloudSimOn')} &amp; {t('sarOnLabel')}
              </li>
            </ul>
          </div>
          <span className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#0F2A4A] px-4 py-2.5 text-sm font-bold text-white transition group-hover:bg-[#173a66] dark:bg-[#38BDF8] dark:text-[#0B1120]">
            {t('homeScientistCta')}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
      </section>

      {/* Clean 4-Metric Bento Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            value: '15–25%',
            label: t('homeMetric1Label'),
            sub: 'FAO-56 ET₀',
            icon: Droplets,
            accent: 'text-[#15803D] bg-[#15803D]/10 dark:text-[#22C55E] dark:bg-[#22C55E]/15',
          },
          {
            value: '7–14 Days',
            label: t('homeMetric2Label'),
            sub: 'NDMI + NDVI',
            icon: AlertTriangle,
            accent: 'text-[#D97706] bg-[#D97706]/10 dark:text-[#FBBF24] dark:bg-[#F59E0B]/15',
          },
          {
            value: '26 Crops',
            label: t('homeMetric3Label'),
            sub: 'Open-Meteo + USDA-SCS',
            icon: Award,
            accent: 'text-[#0F2A4A] bg-[#0F2A4A]/10 dark:text-[#38BDF8] dark:bg-[#38BDF8]/15',
          },
          {
            value: 'All-Weather',
            label: t('homeMetric4Label'),
            sub: 'Sentinel-1 VV/VH',
            icon: CloudOff,
            accent: 'text-[#0F2A4A] bg-[#0F2A4A]/10 dark:text-[#38BDF8] dark:bg-[#38BDF8]/15',
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]"
            >
              <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${metric.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-4 text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                {metric.value}
              </p>
              <p className="mt-1 text-sm font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
                {metric.label}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                {metric.sub}
              </p>
            </div>
          );
        })}
      </section>

      {/* Pilot & ISRO Mission Strip */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="max-w-2xl space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
            <ShieldCheck className="h-4 w-4 text-[#15803D] dark:text-[#22C55E]" />
            <span>Tawa–Sehore Pilot (Madhya Pradesh) + All-India Open Coverage</span>
          </div>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
            Built with pilot polygons in Narmadapuram &amp; Sehore (MP) and a 3-tier Indian village /
            pincode geocoder fused with live Open-Meteo weather across India.
          </p>
        </div>
        <Link
          to="/science"
          onClick={() => setMode('scientist')}
          className="inline-flex items-center gap-2 rounded-xl border border-[#0F2A4A]/20 bg-[#F8FAFC] px-4 py-2.5 text-xs font-bold text-[#0F2A4A] transition hover:bg-[#0F2A4A] hover:text-white dark:border-[#38BDF8]/30 dark:bg-[#0B1120] dark:text-[#38BDF8] dark:hover:bg-[#38BDF8] dark:hover:text-[#0B1120]"
        >
          <span>{t('homeExploreLab')}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>
    </div>
  );
}
