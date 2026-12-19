/* ==================================
   نور القرآن الكريم
   مصدر البيانات: Al-Quran Cloud
================================== */

const API = "https://api.alquran.cloud/v1";

let allSurahs = [];
let currentSurah = null;
let currentFontSize = 29;
let searchNumber = 0;


/* ==================================
   اختصارات الوصول لعناصر الصفحة
================================== */

const $ = (id) => document.getElementById(id);

const list = $("surahs");
const search = $("search");
const searchMessage = $("searchMessage");

const surahTitle = $("surahTitle");
const surahInfo = $("surahInfo");
const ayahsBox = $("ayahs");
const basmala = $("basmala");

const backButton = $("back");
const message = $("msg");

const reciterSelect = $("reciterSelect");
const playButton = $("playButton");
const audio = $("quranAudio");
const audioMessage = $("audioMessage");


/* ==================================
   تنظيف النص العربي لتسهيل البحث
================================== */

function clean(text) {
    return text
        .replace(/[\u064B-\u065F\u0670]/g, "")
        .replace(/[إأآا]/g, "ا")
        .replace(/ى/g, "ي")
        .replace(/ة/g, "ه")
        .trim()
        .toLowerCase();
}


/* ==================================
   جلب قائمة السور
================================== */

async function loadSurahs() {
    try {
        list.innerHTML = '<div class="loading">جاري تحميل السور...</div>';

        const response = await fetch(`${API}/surah`);

        if (!response.ok) {
            throw new Error("تعذر الاتصال بالخدمة");
        }

        const result = await response.json();

        if (result.code !== 200 || !result.data) {
            throw new Error("لم تصل بيانات السور");
        }

        allSurahs = result.data;

        showSurahs(allSurahs);

    } catch (error) {
        list.innerHTML = `
            <div class="loading">
                تعذر تحميل السور
                <br>
                تأكدي من اتصال الإنترنت ثم أعيدي المحاولة
                <br><br>
                <button id="retryButton" class="play-button">
                    إعادة المحاولة
                </button>
            </div>
        `;

        $("retryButton").addEventListener("click", loadSurahs);
    }
}


/* ==================================
   عرض بطاقات السور
================================== */

function showSurahs(surahs) {
    list.innerHTML = "";
    searchMessage.textContent = "";

    if (surahs.length === 0) {
        list.innerHTML = `
            <div class="loading">
                لم يتم العثور على سورة بهذا الاسم
            </div>
        `;
        return;
    }

    surahs.forEach((surah) => {
        const card = document.createElement("button");

        card.type = "button";
        card.className = "surah-card";

        card.innerHTML = `
            <span class="surah-number">${surah.number}</span>

            <span class="surah-details">
                <strong>${surah.name}</strong>
                <small>${surah.numberOfAyahs} آيات</small>
            </span>

            <span class="surah-arrow">‹</span>
        `;

        card.addEventListener("click", () => {
            openSurah(surah);
        });

        list.appendChild(card);
    });
}


/* ==================================
   فتح سورة وجلب آياتها
================================== */

async function openSurah(surah, verseNumber = null) {
    currentSurah = surah;

    message.textContent = "";
    audioMessage.textContent = "";

    surahTitle.textContent = surah.name;
    surahInfo.textContent = `${surah.numberOfAyahs} آيات`;

    ayahsBox.innerHTML = `
        <p class="loading">جاري تحميل آيات السورة...</p>
    `;

    $("readingArea").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    try {
        const response = await fetch(
            `${API}/surah/${surah.number}/quran-uthmani`
        );

        if (!response.ok) {
            throw new Error("تعذر تحميل الآيات");
        }

        const result = await response.json();

        if (result.code !== 200 || !result.data) {
            throw new Error("لم تصل بيانات الآيات");
        }

        const ayahs = result.data.ayahs;

        ayahsBox.innerHTML = "";

        // إظهار البسملة في بداية السورة
        // ما عدا الفاتحة والتوبة
        if (surah.number !== 1 && surah.number !== 9) {
            basmala.style.display = "block";
        } else {
            basmala.style.display = "none";
        }

        ayahs.forEach((ayah) => {
            const verse = document.createElement("span");

            verse.className = "ayah-line";
            verse.id = `ayah-${ayah.numberInSurah}`;

            verse.textContent = ayah.text + " ";

            const number = document.createElement("span");

            number.className = "ayah-number";
            number.textContent = ayah.numberInSurah;

            ayahsBox.appendChild(verse);
            ayahsBox.appendChild(number);
        });

        // العودة إلى الآية التي اختارها المستخدم من البحث
        if (verseNumber) {
            setTimeout(() => {
                const selectedVerse = $(`ayah-${verseNumber}`);

                if (selectedVerse) {
                    selectedVerse.scrollIntoView({
                        behavior: "smooth",
                        block: "center"
                    });
                }
            }, 200);
        }

        // إيقاف الصوت السابق عند تغيير السورة
        audio.pause();
        audio.removeAttribute("src");
        audio.load();

    } catch (error) {
        ayahsBox.innerHTML = `
            <p class="loading">
                حدث خطأ أثناء تحميل السورة
                <br>
                تأكدي من اتصال الإنترنت وحاولي مرة أخرى
            </p>
        `;
    }
}


/* ==================================
   البحث عن السور والآيات
================================== */

search.addEventListener("input", async () => {
    const query = clean(search.value);

    searchNumber++;
    const thisSearch = searchNumber;

    if (query.length === 0) {
        showSurahs(allSurahs);
        return;
    }

    // البحث أولاً في أسماء السور
    const matchingSurahs = allSurahs.filter((surah) => {
        return (
            clean(surah.name).includes(query) ||
            String(surah.number).includes(query) ||
            clean(surah.englishName).includes(query)
        );
    });

    if (matchingSurahs.length > 0) {
        showSurahs(matchingSurahs);
        searchMessage.textContent = "نتائج البحث في أسماء السور";
        return;
    }

    // إذا لم نجد سورة، نبحث في نص الآيات
    list.innerHTML = `
        <div class="loading">جاري البحث في الآيات...</div>
    `;

    try {
        const response = await fetch(
            `${API}/search/${encodeURIComponent(search.value)}/all/ar`
        );

        const result = await response.json();

        if (thisSearch !== searchNumber) {
            return;
        }

        list.innerHTML = "";

        const matches = result.data?.matches || [];

        if (matches.length === 0) {
            list.innerHTML = `
                <div class="loading">
                    لم يتم العثور على نتائج
                </div>
            `;
            return;
        }

        searchMessage.textContent = `تم العثور على ${matches.length} نتيجة`;

        matches.slice(0, 30).forEach((match) => {
            const card = document.createElement("button");

            card.type = "button";
            card.className = "surah-card";

            const details = document.createElement("span");
            details.className = "surah-details";

            const title = document.createElement("strong");
            title.textContent = match.surah.name;

            const description = document.createElement("small");
            description.textContent =
                `الآية رقم ${match.numberInSurah}`;

            const verseText = document.createElement("small");
            verseText.textContent = match.text;

            details.append(title, description, verseText);

            const number = document.createElement("span");
            number.className = "surah-number";
            number.textContent = match.surah.number;

            card.append(number, details);

            card.addEventListener("click", () => {
                openSurah(match.surah, match.numberInSurah);
            });

            list.appendChild(card);
        });

    } catch (error) {
        if (thisSearch === searchNumber) {
            list.innerHTML = `
                <div class="loading">
                    تعذر تنفيذ البحث
                    <br>
                    حاولي مرة أخرى
                </div>
            `;
        }
    }
});


/* ==================================
   زر الرجوع إلى قائمة السور
================================== */

backButton.addEventListener("click", () => {
    audio.pause();

    $("readingArea").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    search.value = "";
    showSurahs(allSurahs);

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});


/* ==================================
   تشغيل تلاوة السورة
================================== */

playButton.addEventListener("click", () => {
    if (!currentSurah) {
        audioMessage.textContent = "اختاري سورة أولاً";
        return;
    }

    const reciter = reciterSelect.value;

    const audioURL =
        `https://cdn.islamic.network/quran/audio-surah/128/${reciter}/${currentSurah.number}.mp3`;

    audioMessage.textContent = "جاري تجهيز التلاوة...";

    audio.src = audioURL;
    audio.load();

    audio.play()
        .then(() => {
            audioMessage.textContent =
                `تلاوة سورة ${currentSurah.name}`;
        })
        .catch(() => {
            audioMessage.textContent =
                "تعذر تشغيل التلاوة حالياً. تأكدي من الإنترنت.";
        });
});


/* ==================================
   تكبير وتصغير خط الآيات
================================== */

function updateFontSize() {
    document.querySelectorAll(".ayah-line").forEach((ayah) => {
        ayah.style.fontSize = `${currentFontSize}px`;
    });
}

$("increaseFont").addEventListener("click", () => {
    currentFontSize = Math.min(currentFontSize + 2, 45);
    updateFontSize();
});

$("decreaseFont").addEventListener("click", () => {
    currentFontSize = Math.max(currentFontSize - 2, 19);
    updateFontSize();
});

$("resetFont").addEventListener("click", () => {
    currentFontSize = 29;
    updateFontSize();
});


/* ==================================
   الوضع الليلي
================================== */

$("themeButton").addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");

    const darkMode =
        document.body.classList.contains("dark-mode");

    $("themeButton").textContent = darkMode ? "☀" : "☾";
});


/* ==================================
   بدء تشغيل الموقع
================================== */

loadSurahs();