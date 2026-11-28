// @openui5/types liefert keine Typen für den Renderer von sap.m.Slider.
declare module "sap/m/SliderRenderer" {
	import type RenderManager from "sap/ui/core/RenderManager";
	import type Slider from "sap/m/Slider";

	/** Renderer von `sap.m.Slider`. */
	const SliderRenderer: {
		/** Renderer-API-Version */
		apiVersion?: number;
		/**
		 * Schreibt das HTML des Reglers.
		 *
		 * @param rm - RenderManager
		 * @param control - der zu rendernde Regler
		 */
		render(rm: RenderManager, control: Slider): void;
	};
	export default SliderRenderer;
}
