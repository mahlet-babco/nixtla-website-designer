export interface EducationResource {
  id: number;
  title: string;
  author: string;
  category: string;
  description: string;
  image: string;
  url: string;
}

export const dataEducationResources: EducationResource[] = [
  {
    id: 1,
    title: "Forecasting: Principles and Practice",
    author: "Rob Hyndman et al.",
    category: "Online Book",
    description:
      "A comprehensive open-source textbook covering forecasting methods with practical Python examples. Features Nixtla's StatsForecast library for modern time series analysis.",
    image: "/img/ecosystem/education/fpppy_front_cover.webp",
    url: "https://otexts.com/fpppy/",
  },
  {
    id: 2,
    title: "Time Series Forecasting Using Foundation Models",
    author: "Marco Peixeiro",
    category: "Book",
    description:
      "Learn to leverage foundation models like TimeGPT for time series forecasting. Covers modern approaches to forecasting with pre-trained models.",
    image:
      "/img/ecosystem/education/time-series-forecasting-using-foundation-models.webp",
    url: "https://www.simonandschuster.com/books/Time-Series-Forecasting-Using-Foundation-Models/Marco-Peixeiro/9781633435896",
  },
  {
    id: 3,
    title: "Modern Forecasting in Practice",
    author: "Tim Januschowski and Jan Gasthaus",
    category: "Course",
    description:
      "A Maven course by the former Amazon scientist covering state-of-the-art forecasting techniques and practical industry applications.",
    image: "/img/ecosystem/education/tim.webp",
    url: "https://maven.com/tim-januschowski/modern-forecasting",
  },
  {
    id: 4,
    title: "Modern Time Series Forecasting with Python",
    author: "Manu Joseph",
    category: "Book",
    description:
      "Industry-ready machine learning and deep learning techniques for time series forecasting. Features hands-on examples with Nixtla packages.",
    image: "/img/ecosystem/education/packt.webp",
    url: "https://www.packtpub.com/en-us/product/modern-time-series-forecasting-with-python-9781803246802",
  },
  {
    id: 5,
    title: "Mastering Modern Time Series Forecasting",
    author: "Valery Manokhin",
    category: "Book",
    description:
      "A comprehensive guide to modern forecasting methods including TimeGPT, covering both theory and practical implementations.",
    image: "/img/ecosystem/education/valery.webp",
    url: "https://valeman.gumroad.com/l/MasteringModernTimeSeriesForecasting",
  },
];
