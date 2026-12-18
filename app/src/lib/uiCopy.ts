export type UiCopy = {
  explore: string;
  review: string;
  setting: string;
  read: string;
  watch: string;
  quiz: string;
  saved: string;
  primaryNav: string;
  exploreTabs: string;
  reviewTabs: string;
  firstLanguage: string;
  firstLanguageHint: string;
  commonTopics: string;
  commonTopicsHint: string;
  language: string;
  languageHint: string;
  topicsPerLanguage: string;
  topicsPerLanguageHint: string;
  selectLanguageFirst: string;
  favoriteLanguages: string;
  favoriteLanguagesHint: string;
  cancel: string;
  done: string;
  refreshFeed: string;
  loading: string;
  yourFeedLede: string;
  shortVideos: string;
  practiceSaved: string;
  articlesVideosSaved: string;
  quizComingSoon: string;
  quizComingSoonHint: string;
  noSaves: string;
  noSavesHint: string;
  articles: string;
  videos: string;
  nothingMatches: string;
  nothingMatchesHint: string;
  noShorts: string;
  noShortsHint: string;
  loadingArticles: string;
  loadingArticlesHint: string;
  loadingShorts: string;
  loadingShortsHint: string;
  feedUnavailable: string;
  watchUnavailable: string;
  selectToTranslate: string;
  settingsNote: string;
};

const EN: UiCopy = {
  explore: "Explore",
  review: "Review",
  setting: "Setting",
  read: "Read",
  watch: "Watch",
  quiz: "Quiz",
  saved: "Saved",
  primaryNav: "Primary",
  exploreTabs: "Explore",
  reviewTabs: "Review",
  firstLanguage: "Your first language",
  firstLanguageHint: "Navigation labels and article translations use this language.",
  commonTopics: "Common Topics",
  commonTopicsHint: "These topics apply to every selected language.",
  language: "Language",
  languageHint: "Tap a selected language to remove it. Use + to choose favorite languages.",
  topicsPerLanguage: "Topics for each language",
  topicsPerLanguageHint:
    "Each tab is a language. The open tab shows that language’s topics. Use + to type a topic for that language only.",
  selectLanguageFirst: "Select a language first.",
  favoriteLanguages: "Favorite languages",
  favoriteLanguagesHint: "Select one or more languages.",
  cancel: "Cancel",
  done: "Done",
  refreshFeed: "Refresh feed",
  loading: "Loading…",
  yourFeedLede: "News matched to your languages and topics.",
  shortVideos: "Short videos",
  practiceSaved: "Practice with what you saved.",
  articlesVideosSaved: "Articles and shorts you tucked away.",
  quizComingSoon: "Quiz coming soon",
  quizComingSoonHint: "This space will turn saved articles and videos into practice questions.",
  noSaves: "No saves yet",
  noSavesHint: "Tap Save on a story or short to keep it here.",
  articles: "Articles",
  videos: "Videos",
  nothingMatches: "Nothing matches yet",
  nothingMatchesHint: "Pick languages and topics in Setting, or clear a few dislikes.",
  noShorts: "No shorts yet",
  noShortsHint: "Pick languages and topics in Setting, or try again after Refresh feed.",
  loadingArticles: "Loading articles…",
  loadingArticlesHint: "Pulling RSS feeds for your languages and topics.",
  loadingShorts: "Loading shorts…",
  loadingShortsHint: "Pulling YouTube Shorts for your languages and topics.",
  feedUnavailable: "Feed unavailable",
  watchUnavailable: "Watch unavailable",
  selectToTranslate: "Select any sentence to translate it into your first language.",
  settingsNote:
    "Watch uses free YouTube Shorts channel feeds ranked like Read. Instagram is not included because Meta has no free commercial open API for Reels.",
};

const FR: UiCopy = {
  ...EN,
  explore: "Explorer",
  review: "Réviser",
  setting: "Réglages",
  read: "Lire",
  watch: "Regarder",
  quiz: "Quiz",
  saved: "Enregistrés",
  primaryNav: "Navigation principale",
  firstLanguage: "Votre première langue",
  firstLanguageHint: "Les libellés de navigation et les traductions d’articles utilisent cette langue.",
  commonTopics: "Sujets communs",
  commonTopicsHint: "Ces sujets s’appliquent à chaque langue sélectionnée.",
  language: "Langue",
  languageHint: "Touchez une langue pour la retirer. Utilisez + pour choisir vos langues favorites.",
  topicsPerLanguage: "Sujets par langue",
  topicsPerLanguageHint:
    "Chaque onglet est une langue. L’onglet ouvert montre ses sujets. Utilisez + pour en ajouter un pour cette langue seulement.",
  selectLanguageFirst: "Sélectionnez d’abord une langue.",
  favoriteLanguages: "Langues favorites",
  favoriteLanguagesHint: "Sélectionnez une ou plusieurs langues.",
  cancel: "Annuler",
  done: "Terminé",
  refreshFeed: "Actualiser le flux",
  loading: "Chargement…",
  yourFeedLede: "Actualités adaptées à vos langues et sujets.",
  shortVideos: "Courtes vidéos",
  practiceSaved: "Entraînez-vous avec ce que vous avez enregistré.",
  articlesVideosSaved: "Articles et vidéos mis de côté.",
  quizComingSoon: "Quiz bientôt disponible",
  quizComingSoonHint: "Cet espace transformera vos enregistrements en questions d’entraînement.",
  noSaves: "Rien d’enregistré",
  noSavesHint: "Touchez Enregistrer sur un article ou une vidéo pour le garder ici.",
  articles: "Articles",
  videos: "Vidéos",
  nothingMatches: "Aucun résultat pour l’instant",
  nothingMatchesHint: "Choisissez des langues et des sujets dans Réglages, ou retirez quelques « je n’aime pas ».",
  noShorts: "Aucune courte vidéo",
  noShortsHint: "Choisissez des langues et des sujets dans Réglages, ou réessayez après Actualiser le flux.",
  loadingArticles: "Chargement des articles…",
  loadingArticlesHint: "Récupération des flux RSS pour vos langues et sujets.",
  loadingShorts: "Chargement des courtes vidéos…",
  loadingShortsHint: "Récupération des YouTube Shorts pour vos langues et sujets.",
  feedUnavailable: "Flux indisponible",
  watchUnavailable: "Vidéos indisponibles",
  selectToTranslate: "Sélectionnez une phrase pour la traduire dans votre première langue.",
  settingsNote:
    "Regarder utilise des flux YouTube Shorts gratuits, classés comme Lire. Instagram n’est pas inclus : Meta n’offre pas d’API ouverte et gratuite pour les Reels.",
};

const ZH: UiCopy = {
  ...EN,
  explore: "探索",
  review: "复习",
  setting: "设置",
  read: "阅读",
  watch: "观看",
  quiz: "测验",
  saved: "已保存",
  primaryNav: "主导航",
  firstLanguage: "你的第一语言",
  firstLanguageHint: "导航文字和文章翻译都使用这个语言。",
  commonTopics: "通用主题",
  commonTopicsHint: "这些主题适用于所有已选语言。",
  language: "语言",
  languageHint: "点选已选语言可移除。用 + 选择常用语言。",
  topicsPerLanguage: "各语言主题",
  topicsPerLanguageHint: "每个标签是一种语言。打开的标签显示该语言的主题。用 + 只为该语言添加主题。",
  selectLanguageFirst: "请先选择一种语言。",
  favoriteLanguages: "常用语言",
  favoriteLanguagesHint: "选择一种或多种语言。",
  cancel: "取消",
  done: "完成",
  refreshFeed: "刷新信息流",
  loading: "加载中…",
  yourFeedLede: "按你的语言和主题匹配的新闻。",
  shortVideos: "短视频",
  practiceSaved: "用已保存的内容练习。",
  articlesVideosSaved: "你收藏的文章和短视频。",
  quizComingSoon: "测验即将推出",
  quizComingSoonHint: "这里会把已保存的文章和视频变成练习题。",
  noSaves: "还没有收藏",
  noSavesHint: "在文章或短视频上点保存，就会出现在这里。",
  articles: "文章",
  videos: "视频",
  nothingMatches: "暂无匹配内容",
  nothingMatchesHint: "在设置里选择语言和主题，或清除一些不喜欢。",
  noShorts: "暂无短视频",
  noShortsHint: "在设置里选择语言和主题，或在刷新信息流后重试。",
  loadingArticles: "正在加载文章…",
  loadingArticlesHint: "正在获取对应语言和主题的 RSS。",
  loadingShorts: "正在加载短视频…",
  loadingShortsHint: "正在获取对应语言和主题的 YouTube Shorts。",
  feedUnavailable: "信息流不可用",
  watchUnavailable: "观看不可用",
  selectToTranslate: "选中任意句子，即可翻译成你的第一语言。",
  settingsNote:
    "观看使用免费的 YouTube Shorts 频道源，排序方式与阅读相同。未包含 Instagram：Meta 没有可商用的免费开放 Reels API。",
};

const ES: UiCopy = {
  ...EN,
  explore: "Explorar",
  review: "Repasar",
  setting: "Ajustes",
  read: "Leer",
  watch: "Ver",
  quiz: "Quiz",
  saved: "Guardados",
  primaryNav: "Navegación principal",
  firstLanguage: "Tu primera lengua",
  firstLanguageHint: "Las etiquetas de navegación y las traducciones de artículos usan esta lengua.",
  commonTopics: "Temas comunes",
  commonTopicsHint: "Estos temas se aplican a cada lengua seleccionada.",
  language: "Lengua",
  languageHint: "Toca una lengua seleccionada para quitarla. Usa + para elegir tus lenguas favoritas.",
  topicsPerLanguage: "Temas por lengua",
  topicsPerLanguageHint:
    "Cada pestaña es una lengua. La pestaña abierta muestra sus temas. Usa + para añadir un tema solo para esa lengua.",
  selectLanguageFirst: "Selecciona primero una lengua.",
  favoriteLanguages: "Lenguas favoritas",
  favoriteLanguagesHint: "Selecciona una o más lenguas.",
  cancel: "Cancelar",
  done: "Listo",
  refreshFeed: "Actualizar el feed",
  loading: "Cargando…",
  yourFeedLede: "Noticias adaptadas a tus lenguas y temas.",
  shortVideos: "Vídeos cortos",
  practiceSaved: "Practica con lo que guardaste.",
  articlesVideosSaved: "Artículos y vídeos que guardaste.",
  quizComingSoon: "Quiz próximamente",
  quizComingSoonHint: "Este espacio convertirá tus guardados en preguntas de práctica.",
  noSaves: "Aún no hay guardados",
  noSavesHint: "Toca Guardar en un artículo o vídeo para verlo aquí.",
  articles: "Artículos",
  videos: "Vídeos",
  nothingMatches: "Nada coincide aún",
  nothingMatchesHint: "Elige lenguas y temas en Ajustes, o quita algunos «no me gusta».",
  noShorts: "Aún no hay cortos",
  noShortsHint: "Elige lenguas y temas en Ajustes, o inténtalo de nuevo tras Actualizar el feed.",
  loadingArticles: "Cargando artículos…",
  loadingArticlesHint: "Obteniendo RSS para tus lenguas y temas.",
  loadingShorts: "Cargando cortos…",
  loadingShortsHint: "Obteniendo YouTube Shorts para tus lenguas y temas.",
  feedUnavailable: "Feed no disponible",
  watchUnavailable: "Ver no disponible",
  selectToTranslate: "Selecciona cualquier frase para traducirla a tu primera lengua.",
  settingsNote:
    "Ver usa feeds gratuitos de YouTube Shorts, clasificados como Leer. Instagram no está incluido: Meta no ofrece una API abierta y gratuita para Reels.",
};

const JA: UiCopy = {
  ...EN,
  explore: "探索",
  review: "復習",
  setting: "設定",
  read: "読む",
  watch: "見る",
  quiz: "クイズ",
  saved: "保存済み",
  primaryNav: "メインナビ",
  firstLanguage: "あなたの第一言語",
  firstLanguageHint: "ナビの文言と記事の翻訳に使います。",
  commonTopics: "共通トピック",
  commonTopicsHint: "これらのトピックは選択したすべての言語に適用されます。",
  language: "言語",
  languageHint: "選択中の言語をタップすると削除できます。+ でお気に入り言語を選びます。",
  topicsPerLanguage: "言語ごとのトピック",
  topicsPerLanguageHint:
    "各タブは言語です。開いているタブがその言語のトピックを表示します。+ でその言語だけのトピックを追加できます。",
  selectLanguageFirst: "先に言語を選んでください。",
  favoriteLanguages: "お気に入りの言語",
  favoriteLanguagesHint: "1つ以上の言語を選んでください。",
  cancel: "キャンセル",
  done: "完了",
  refreshFeed: "フィードを更新",
  loading: "読み込み中…",
  yourFeedLede: "言語とトピックに合わせたニュース。",
  shortVideos: "ショート動画",
  practiceSaved: "保存した内容で練習します。",
  articlesVideosSaved: "後で読むために保存した記事と動画。",
  quizComingSoon: "クイズは近日公開",
  quizComingSoonHint: "ここに保存した記事と動画から練習問題が作られます。",
  noSaves: "まだ保存がありません",
  noSavesHint: "記事やショートで保存をタップするとここに表示されます。",
  articles: "記事",
  videos: "動画",
  nothingMatches: "まだ一致するものがありません",
  nothingMatchesHint: "設定で言語とトピックを選ぶか、いくつか「低評価」を解除してください。",
  noShorts: "ショートがまだありません",
  noShortsHint: "設定で言語とトピックを選ぶか、フィード更新のあと再試行してください。",
  loadingArticles: "記事を読み込み中…",
  loadingArticlesHint: "言語とトピックに合う RSS を取得しています。",
  loadingShorts: "ショートを読み込み中…",
  loadingShortsHint: "言語とトピックに合う YouTube Shorts を取得しています。",
  feedUnavailable: "フィードを利用できません",
  watchUnavailable: "視聴を利用できません",
  selectToTranslate: "文を選択すると、第一言語に翻訳されます。",
  settingsNote:
    "見るは無料の YouTube Shorts チャンネルフィードを、読むと同じ順位付けで使います。Instagram は含まれません。Meta には Reels 向けの無料商用オープン API がありません。",
};

const DE: UiCopy = {
  ...EN,
  explore: "Entdecken",
  review: "Wiederholen",
  setting: "Einstellung",
  read: "Lesen",
  watch: "Schauen",
  quiz: "Quiz",
  saved: "Gespeichert",
  primaryNav: "Hauptnavigation",
  firstLanguage: "Ihre Erstsprache",
  firstLanguageHint: "Navigationsbeschriftungen und Artikelübersetzungen nutzen diese Sprache.",
  commonTopics: "Gemeinsame Themen",
  commonTopicsHint: "Diese Themen gelten für jede ausgewählte Sprache.",
  language: "Sprache",
  languageHint: "Tippen Sie eine ausgewählte Sprache, um sie zu entfernen. Mit + wählen Sie Lieblingssprachen.",
  topicsPerLanguage: "Themen pro Sprache",
  topicsPerLanguageHint:
    "Jeder Tab ist eine Sprache. Der offene Tab zeigt deren Themen. Mit + fügen Sie ein Thema nur für diese Sprache hinzu.",
  selectLanguageFirst: "Wählen Sie zuerst eine Sprache.",
  favoriteLanguages: "Lieblingssprachen",
  favoriteLanguagesHint: "Wählen Sie eine oder mehrere Sprachen.",
  cancel: "Abbrechen",
  done: "Fertig",
  refreshFeed: "Feed aktualisieren",
  loading: "Laden…",
  yourFeedLede: "Nachrichten passend zu Ihren Sprachen und Themen.",
  shortVideos: "Kurzvideos",
  practiceSaved: "Üben Sie mit dem, was Sie gespeichert haben.",
  articlesVideosSaved: "Artikel und Videos, die Sie beiseitegelegt haben.",
  quizComingSoon: "Quiz kommt bald",
  quizComingSoonHint: "Hier werden gespeicherte Artikel und Videos zu Übungsfragen.",
  noSaves: "Noch nichts gespeichert",
  noSavesHint: "Tippen Sie Speichern bei einem Artikel oder Video, um es hier zu behalten.",
  articles: "Artikel",
  videos: "Videos",
  nothingMatches: "Noch keine Treffer",
  nothingMatchesHint: "Wählen Sie Sprachen und Themen in Einstellung, oder entfernen Sie einige Ablehnungen.",
  noShorts: "Noch keine Shorts",
  noShortsHint: "Wählen Sie Sprachen und Themen in Einstellung, oder versuchen Sie es nach Feed aktualisieren erneut.",
  loadingArticles: "Artikel werden geladen…",
  loadingArticlesHint: "RSS-Feeds für Ihre Sprachen und Themen werden geladen.",
  loadingShorts: "Shorts werden geladen…",
  loadingShortsHint: "YouTube Shorts für Ihre Sprachen und Themen werden geladen.",
  feedUnavailable: "Feed nicht verfügbar",
  watchUnavailable: "Schauen nicht verfügbar",
  selectToTranslate: "Markieren Sie einen Satz, um ihn in Ihre Erstsprache zu übersetzen.",
  settingsNote:
    "Schauen nutzt kostenlose YouTube-Shorts-Kanäle, gerankt wie Lesen. Instagram fehlt: Meta bietet keine freie kommerzielle offene API für Reels.",
};

const IT: UiCopy = {
  ...EN,
  explore: "Esplora",
  review: "Ripassa",
  setting: "Impostazioni",
  read: "Leggi",
  watch: "Guarda",
  quiz: "Quiz",
  saved: "Salvati",
  primaryNav: "Navigazione principale",
  firstLanguage: "La tua prima lingua",
  firstLanguageHint: "Le etichette di navigazione e le traduzioni degli articoli usano questa lingua.",
  commonTopics: "Argomenti comuni",
  commonTopicsHint: "Questi argomenti valgono per ogni lingua selezionata.",
  language: "Lingua",
  languageHint: "Tocca una lingua selezionata per rimuoverla. Usa + per scegliere le lingue preferite.",
  topicsPerLanguage: "Argomenti per lingua",
  topicsPerLanguageHint:
    "Ogni scheda è una lingua. La scheda aperta mostra i suoi argomenti. Usa + per aggiungere un argomento solo per quella lingua.",
  selectLanguageFirst: "Seleziona prima una lingua.",
  favoriteLanguages: "Lingue preferite",
  favoriteLanguagesHint: "Seleziona una o più lingue.",
  cancel: "Annulla",
  done: "Fatto",
  refreshFeed: "Aggiorna il feed",
  loading: "Caricamento…",
  yourFeedLede: "Notizie adatte alle tue lingue e ai tuoi argomenti.",
  shortVideos: "Video brevi",
  practiceSaved: "Esercitati con ciò che hai salvato.",
  articlesVideosSaved: "Articoli e video messi da parte.",
  quizComingSoon: "Quiz in arrivo",
  quizComingSoonHint: "Questo spazio trasformerà i salvati in domande di esercizio.",
  noSaves: "Nessun salvataggio",
  noSavesHint: "Tocca Salva su un articolo o video per tenerlo qui.",
  articles: "Articoli",
  videos: "Video",
  nothingMatches: "Nessuna corrispondenza",
  nothingMatchesHint: "Scegli lingue e argomenti in Impostazioni, oppure togli alcuni «non mi piace».",
  noShorts: "Nessun short",
  noShortsHint: "Scegli lingue e argomenti in Impostazioni, oppure riprova dopo Aggiorna il feed.",
  loadingArticles: "Caricamento articoli…",
  loadingArticlesHint: "Recupero dei feed RSS per le tue lingue e argomenti.",
  loadingShorts: "Caricamento short…",
  loadingShortsHint: "Recupero di YouTube Shorts per le tue lingue e argomenti.",
  feedUnavailable: "Feed non disponibile",
  watchUnavailable: "Guarda non disponibile",
  selectToTranslate: "Seleziona una frase per tradurla nella tua prima lingua.",
  settingsNote:
    "Guarda usa feed gratuiti di YouTube Shorts, classificati come Leggi. Instagram non è incluso: Meta non offre un’API aperta e gratuita per i Reels.",
};

const PT: UiCopy = {
  ...EN,
  explore: "Explorar",
  review: "Revisar",
  setting: "Definições",
  read: "Ler",
  watch: "Ver",
  quiz: "Quiz",
  saved: "Guardados",
  primaryNav: "Navegação principal",
  firstLanguage: "A sua primeira língua",
  firstLanguageHint: "Os rótulos de navegação e as traduções de artigos usam esta língua.",
  commonTopics: "Tópicos comuns",
  commonTopicsHint: "Estes tópicos aplicam-se a cada língua selecionada.",
  language: "Língua",
  languageHint: "Toque numa língua selecionada para a remover. Use + para escolher as línguas favoritas.",
  topicsPerLanguage: "Tópicos por língua",
  topicsPerLanguageHint:
    "Cada separador é uma língua. O separador aberto mostra os seus tópicos. Use + para acrescentar um tópico só para essa língua.",
  selectLanguageFirst: "Selecione primeiro uma língua.",
  favoriteLanguages: "Línguas favoritas",
  favoriteLanguagesHint: "Selecione uma ou mais línguas.",
  cancel: "Cancelar",
  done: "Concluído",
  refreshFeed: "Atualizar o feed",
  loading: "A carregar…",
  yourFeedLede: "Notícias adaptadas às suas línguas e tópicos.",
  shortVideos: "Vídeos curtos",
  practiceSaved: "Pratique com o que guardou.",
  articlesVideosSaved: "Artigos e vídeos que pôs de lado.",
  quizComingSoon: "Quiz em breve",
  quizComingSoonHint: "Este espaço transformará os guardados em perguntas de prática.",
  noSaves: "Ainda sem guardados",
  noSavesHint: "Toque em Guardar num artigo ou vídeo para o manter aqui.",
  articles: "Artigos",
  videos: "Vídeos",
  nothingMatches: "Ainda sem correspondências",
  nothingMatchesHint: "Escolha línguas e tópicos em Definições, ou remova alguns «não gosto».",
  noShorts: "Ainda sem shorts",
  noShortsHint: "Escolha línguas e tópicos em Definições, ou tente de novo após Atualizar o feed.",
  loadingArticles: "A carregar artigos…",
  loadingArticlesHint: "A obter RSS para as suas línguas e tópicos.",
  loadingShorts: "A carregar shorts…",
  loadingShortsHint: "A obter YouTube Shorts para as suas línguas e tópicos.",
  feedUnavailable: "Feed indisponível",
  watchUnavailable: "Ver indisponível",
  selectToTranslate: "Selecione qualquer frase para a traduzir para a sua primeira língua.",
  settingsNote:
    "Ver usa feeds gratuitos de YouTube Shorts, classificados como Ler. O Instagram não está incluído: a Meta não oferece uma API aberta e gratuita para Reels.",
};

const BY_LANGUAGE: Record<string, UiCopy> = {
  English: EN,
  Français: FR,
  中文: ZH,
  Español: ES,
  日本語: JA,
  Deutsch: DE,
  Italiano: IT,
  Português: PT,
};

export function uiCopyFor(firstLanguage: string): UiCopy {
  return BY_LANGUAGE[firstLanguage] ?? EN;
}
