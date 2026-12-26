export const BASE_PRICE = 21_900_000;

export const PAINTS = [
  { name: "Натуральный титан", color: "#8f8a81", price: 0 },
  { name: "Rosso Corsa", color: "#a80408", price: 350_000 },
  { name: "Ультрамарин", color: "#14368f", price: 290_000 },
  { name: "Белый жемчуг", color: "#e8e8e6", price: 240_000 },
  { name: "Чёрный космос", color: "#0c0c0f", price: 190_000 },
  { name: "Giallo", color: "#e8a900", price: 350_000 },
  { name: "Изумруд", color: "#0b4a34", price: 420_000 },
];

export const RIMS = [
  { name: "Серебро", color: "#d9d9de", price: 0 },
  { name: "Графит", color: "#1d1d20", price: 180_000 },
  { name: "Золото", color: "#c59a52", price: 260_000 },
];

const img = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=1400`;

export const CARS = [
  { name: "Mercedes-AMG GT", tag: "Гран-туризмо без компромиссов.", price: 14_500_000, hp: 522, acc: "3,8", top: 310, img: img(26563770) },
  { name: "BMW M3 Competition", tag: "Будни. Но на максималках.", price: 11_900_000, hp: 510, acc: "3,9", top: 290, img: img(29580174) },
  { name: "Lamborghini Huracán", tag: "Громче любых слов.", price: 32_700_000, hp: 640, acc: "2,9", top: 325, img: img(9661272) },
  { name: "BMW M4", tag: "Характер в каждой линии.", price: 9_800_000, hp: 450, acc: "4,1", top: 280, img: img(6920503) },
];

export const rub = (n: number) => Math.round(n).toLocaleString("ru-RU") + " ₽";
