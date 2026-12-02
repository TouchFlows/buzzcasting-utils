import type { IAnimation } from "./IAnimation";
import type { IBubbles } from "./IBubbles";
import type { ICardImage } from "./ICardImage";
import type { ICardsGrid } from "./ICatrdsGrid";
import type { IConfig } from "./IConfig";
import type { ICssCard, ICssContents, ICssCloud, ICssSeries } from "./ICss";
import type { IDate, IDateFormat, ITime } from "./IDateTime";
import type { IDimensions } from "./IDimensions";
import type { IGlobe } from "./IGlobe";
import type { IGraphStyle } from "./IGraphStyle";
import type { IGridLayout } from "./IGridLayout";
import type { ILegend } from "./ILegend";
import type { IPie } from "./IPie";
import type { IShowCard, IShowCloud, IShowSeries } from "./IShow";
import type { IWords } from "./IWords";

export interface ICardOptions {
  animation?: IAnimation;
  brand?: IBrand;
  css?: ICssCard;
  dateformat?: IDateFormat;
  debug?: boolean;
  delay?: number;
  globe?: IGlobe;
  grid?: IGridLayout;
  locale?: string;
  show?: IShowCard;
}

export interface IContentsOptions {
  css?: ICssContents;
  date?: IDate;
  globe?: IGlobe;
  locale: string;
  qr?: Qr;
  time?: ITime;
  youtube?: Youtube;
}

export interface ICloudOptions {
  animation?: IAnimation;
  component?: string;
  css?: ICssCloud;
  bubbles?: IBubbles;
  config?: IConfig;
  colors?: string;
  data?: Data;
  time?: ITime;
  date?: IDate;
  debug?: boolean;
  dimensions?: IDimensions;
  globe?: IGlobe;
  grid?: ICardsGrid;
  highlight?: IHighlight;
  image?: ICardImage;
  kpi?: Kpi;
  legend?: ILegend;
  pie?: IPie;
  show?: IShowCloud;
  words?: IWords;
}

export interface ISeriesOptions {
  colors?: string;
  config?: IConfig;
  css?: ICssSeries;
  time?: ITime;
  date?: IDate;
  dimensions?: IDimensions;
  graph?: IGraphStyle;
  legend?: ILegend;
  pie?: IPie;
  show?: IShowSeries;
}

export interface IGraphOptions {
  colors?: string;
  config?: IConfig;
  css?: ICssSeries;
  time?: ITime;
  date?: IDate;
  dimensions?: IDimensions;
  graph?: IGraphStyle;
  show?: IShowSeries;
}

/**
 * Card
 */

export interface IBrand {
  show?: boolean;
  size?: string;
}

/**
 * Cloud
 */
export interface Data {
  dashboard: string;
  type: string;
  widget: string;
}

export interface Kpi {
  name: string;
}

export interface IHighlight {
  label?: string;
  color?: string[];
}

/**
 * Contents
 */
export interface Qr {
  text: string;
  correction: string;
  margin: number;
  scale: number;
  colorDark: string;
  colorLight: string;
  outputMode: string;
}

export interface Youtube {
  list: string;
  title: string;
}

/**
 * Series
 */
export interface Percentage {
  count: boolean;
  change: boolean;
}
