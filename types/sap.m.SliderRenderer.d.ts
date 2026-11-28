// @openui5/types has no types for the renderer of sap.m.Slider.
declare module "sap/m/SliderRenderer" {
	import type RenderManager from "sap/ui/core/RenderManager";
	import type Slider from "sap/m/Slider";

	/** Renderer of `sap.m.Slider`. */
	const SliderRenderer: {
		/** Renderer API version */
		apiVersion?: number;
		/**
		 * Writes the HTML of the slider.
		 *
		 * @param rm - RenderManager
		 * @param control - the slider to render
		 */
		render(rm: RenderManager, control: Slider): void;
	};
	export default SliderRenderer;
}
