// @openui5/types liefert keine Typen für den Renderer von sap.m.Slider.
declare module "sap/m/SliderRenderer" {
	import type RenderManager from "sap/ui/core/RenderManager";
	import type Slider from "sap/m/Slider";

	const SliderRenderer: {
		apiVersion?: number;
		render(rm: RenderManager, control: Slider): void;
	};
	export default SliderRenderer;
}
