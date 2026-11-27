import { effectiveUiLanguage } from "./addon-access";

// Texts of the addon (play time, death counter, its settings tab).
// Kept apart from the upstream i18n files so merging upstream never conflicts.

const EN = {
  "playtime.name": "Play time",
  "playtime.played": "played",
  "playtime.age": "age",
  "playtime.paused": "paused",
  "playtime.type_played": "type /played",
  "playtime.type_age": "type /age",
  "playtime.type_both": "type /played and /age in the game",
  "deaths.name": "Death counter",
  "deaths.label": "deaths",
  "deaths.waiting": "waiting for the first death or level-up",
  "deaths.add": "Add one death",
  "deaths.remove": "Remove one death",
  "deaths.reset": "reset",
  "deaths.reset_hint": "Set the counter to zero",
  "settings.title": "Counters",
  "settings.ui_language": "Addon language",
  "settings.ui_language_game": "Same as the game language",
  "settings.enabled": "Show on screen",
  "settings.size": "Size",
  "settings.show_age": "Show character age (/age)",
  "settings.character": "Character name",
  "settings.character_auto": "automatic",
  "settings.character_hint":
    "Whose deaths are counted. Automatic uses the first character seen in the game log; set the name if you play in a party.",
  "settings.log_warning":
    'These counters read the game log. Turn on "Read client log" in the General tab, otherwise nothing is counted.',
} as const;

type Key = keyof typeof EN;

const PT_BR: Record<Key, string> = {
  "playtime.name": "Tempo de jogo",
  "playtime.played": "jogado",
  "playtime.age": "idade",
  "playtime.paused": "pausado",
  "playtime.type_played": "digite /played",
  "playtime.type_age": "digite /age",
  "playtime.type_both": "digite /played e /age no jogo",
  "deaths.name": "Contador de mortes",
  "deaths.label": "mortes",
  "deaths.waiting": "aguardando a primeira morte ou subida de nível",
  "deaths.add": "Somar uma morte",
  "deaths.remove": "Tirar uma morte",
  "deaths.reset": "zerar",
  "deaths.reset_hint": "Zerar o contador",
  "settings.title": "Contadores",
  "settings.ui_language": "Idioma do addon",
  "settings.ui_language_game": "Igual ao idioma do jogo",
  "settings.enabled": "Mostrar na tela",
  "settings.size": "Tamanho",
  "settings.show_age": "Mostrar a idade do personagem (/age)",
  "settings.character": "Nome do personagem",
  "settings.character_auto": "automático",
  "settings.character_hint":
    "De quem as mortes são contadas. O automático usa o primeiro personagem visto no log do jogo; informe o nome se você joga em grupo.",
  "settings.log_warning":
    'Estes contadores leem o log do jogo. Ative "Ler o log do cliente" na aba Geral, senão nada é contado.',
};

/** Addon text in the chosen language (English if missing). */
export function at(key: Key): string {
  return effectiveUiLanguage() === "pt-BR" ? (PT_BR[key] ?? EN[key]) : EN[key];
}
