import type { ICloud } from "./ICloud";
import type { IDashboard } from "./IDashboards";
import type { IImage } from "./IImages";
import type { ILayoutSlide } from "./ILayout";
import type { IMessage } from "./IMessages";
import type { IPreference } from "./IPreferences";
import type { IPresentation } from "./IPresentations";
import type { IQuery } from "./IQuery";
import type { ISeries } from "./ISeries";
import type { IWidget } from "./IWidgets";

export interface IApiResponse {
  data:
    | IDashboard[]
    | IImage[]
    | IMessage[]
    | ISeries
    | ICloud
    | ILayoutSlide[]
    | IPresentation[]
    | IPreference[]
    | IWidget[]
    | null;
  message: string;
  success: boolean;
  query?: IQuery;
}
