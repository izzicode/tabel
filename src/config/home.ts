// Описание дома. Чтобы подключить реальный дом — замените entity_id
// на сущности из вашего Home Assistant, а координаты (x, y) — на точки
// светильников на плане (viewBox плана 1000 x 700).

export interface LightPoint {
  entity_id: string;
  name: string;
  x: number;
  y: number;
}

export interface Room {
  id: string;
  name: string;
  icon: string;
  color: string;
  /** Прямоугольник комнаты на плане — по клику включает/выключает свет. */
  area: { x: number; y: number; w: number; h: number };
  lights: LightPoint[];
}

export interface Scene {
  entity_id: string;
  name: string;
  subtitle: string;
  icon: string;
  color: string;
  /** Состояния для демо-режима. В Home Assistant сцена хранится на сервере. */
  demo: Record<string, { state: "on" | "off"; brightness?: number }>;
}

export const home = {
  owner: "Рикардо",
  weather: "weather.home",
  climate: "climate.living_room",
  alarm: "alarm_control_panel.home",
  covers: ["cover.living_room", "cover.kitchen", "cover.master_bedroom"],
  cameras: [
    { entity_id: "camera.front_door", name: "Входная дверь" },
    { entity_id: "camera.garage", name: "Гараж" },
    { entity_id: "camera.pool", name: "Бассейн" },
    { entity_id: "camera.backyard", name: "Задний двор" },
  ],
  rooms: [
    {
      id: "living",
      name: "Гостиная",
      icon: "sofa",
      color: "#f5c542",
      area: { x: 300, y: 250, w: 420, h: 200 },
      lights: [
        { entity_id: "light.living_main", name: "Люстра", x: 420, y: 340 },
        { entity_id: "light.living_spots", name: "Споты", x: 560, y: 300 },
        { entity_id: "light.living_lamp", name: "Торшер", x: 650, y: 400 },
        { entity_id: "light.living_strip", name: "LED-лента", x: 340, y: 420 },
      ],
    },
    {
      id: "kitchen",
      name: "Кухня",
      icon: "chef",
      color: "#3fa9f5",
      area: { x: 300, y: 60, w: 300, h: 190 },
      lights: [
        { entity_id: "light.kitchen_island", name: "Над островом", x: 420, y: 150 },
        { entity_id: "light.kitchen_dining", name: "Над столом", x: 530, y: 120 },
        { entity_id: "light.kitchen_counter", name: "Рабочая зона", x: 340, y: 200 },
      ],
    },
    {
      id: "pool",
      name: "Бассейн",
      icon: "pool",
      color: "#22c3e6",
      area: { x: 620, y: 60, w: 320, h: 190 },
      lights: [
        { entity_id: "light.pool_1", name: "Подсветка 1", x: 700, y: 130 },
        { entity_id: "light.pool_2", name: "Подсветка 2", x: 820, y: 130 },
        { entity_id: "light.pool_deck", name: "Терраса", x: 880, y: 220 },
      ],
    },
    {
      id: "stairs",
      name: "Лестница",
      icon: "stairs",
      color: "#3ccf8e",
      area: { x: 60, y: 260, w: 220, h: 190 },
      lights: [
        { entity_id: "light.stairs_low", name: "Нижний пролёт", x: 120, y: 410 },
        { entity_id: "light.stairs_mid", name: "Средний пролёт", x: 170, y: 350 },
        { entity_id: "light.stairs_top", name: "Верхний пролёт", x: 220, y: 290 },
      ],
    },
    {
      id: "service",
      name: "Прачечная",
      icon: "washer",
      color: "#f2643f",
      area: { x: 60, y: 60, w: 220, h: 190 },
      lights: [
        { entity_id: "light.service_main", name: "Основной", x: 130, y: 120 },
        { entity_id: "light.service_wc", name: "Санузел", x: 220, y: 110 },
        { entity_id: "light.service_hall", name: "Коридор", x: 170, y: 210 },
      ],
    },
    {
      id: "garden",
      name: "Сад",
      icon: "leaf",
      color: "#4bd3a0",
      area: { x: 60, y: 470, w: 880, h: 180 },
      lights: [
        { entity_id: "light.garden_palms", name: "Пальмы", x: 90, y: 560 },
        { entity_id: "light.garden_path", name: "Дорожка", x: 300, y: 630 },
        { entity_id: "light.garden_garage", name: "Гараж", x: 520, y: 520 },
        { entity_id: "light.garden_flowers", name: "Клумба", x: 900, y: 560 },
        { entity_id: "light.garden_gate", name: "Ворота", x: 720, y: 630 },
      ],
    },
  ] satisfies Room[],
  scenes: [] as Scene[],
};

const allLights = home.rooms.flatMap((r) => r.lights.map((l) => l.entity_id));
const only = (ids: string[], brightness = 255) =>
  Object.fromEntries(allLights.map((id) => [id, ids.includes(id) ? { state: "on" as const, brightness } : { state: "off" as const }]));

home.scenes = [
  {
    entity_id: "scene.day",
    name: "День",
    subtitle: "Всё освещение",
    icon: "sun",
    color: "#f5c542",
    demo: only(allLights),
  },
  {
    entity_id: "scene.night",
    name: "Ночь",
    subtitle: "Мягкий свет",
    icon: "moon",
    color: "#4f6bff",
    demo: only(["light.living_lamp", "light.stairs_low", "light.garden_path", "light.pool_1", "light.pool_2"], 90),
  },
  {
    entity_id: "scene.cinema",
    name: "Кино",
    subtitle: "Приглушённый свет",
    icon: "film",
    color: "#a35cff",
    demo: only(["light.living_strip"], 40),
  },
  {
    entity_id: "scene.relax",
    name: "Релакс",
    subtitle: "Уютная атмосфера",
    icon: "leaf",
    color: "#3ccf8e",
    demo: only(["light.living_lamp", "light.living_strip", "light.pool_1", "light.pool_2", "light.pool_deck", "light.garden_palms"], 140),
  },
];
