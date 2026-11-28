import { PropertyBindingInfo } from "sap/ui/base/ManagedObject";
import { $ControlSettings } from "sap/ui/core/Control";

declare module "./Spectrum" {

    /**
     * Interface defining the settings object used in constructor calls
     */
    interface $SpectrumSettings extends $ControlSettings {
        path?: string | PropertyBindingInfo;
        peakX?: number | PropertyBindingInfo | `{${string}}`;
        ariaLabel?: string | PropertyBindingInfo;
    }

    export default interface Spectrum {

        // property: path

        /**
         * Gets current value of property "path".
         *
         * Default value is: ""
         * @returns Value of property "path"
         */
        getPath(): string;

        /**
         * Sets a new value for property "path".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: ""
         * @param [path=""] New value for property "path"
         * @returns Reference to "this" in order to allow method chaining
         */
        setPath(path: string): this;

        // property: peakX

        /**
         * Gets current value of property "peakX".
         *
         * Default value is: -1
         * @returns Value of property "peakX"
         */
        getPeakX(): number;

        /**
         * Sets a new value for property "peakX".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: -1
         * @param [peakX=-1] New value for property "peakX"
         * @returns Reference to "this" in order to allow method chaining
         */
        setPeakX(peakX: number): this;

        // property: ariaLabel

        /**
         * Gets current value of property "ariaLabel".
         *
         * Default value is: ""
         * @returns Value of property "ariaLabel"
         */
        getAriaLabel(): string;

        /**
         * Sets a new value for property "ariaLabel".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: ""
         * @param [ariaLabel=""] New value for property "ariaLabel"
         * @returns Reference to "this" in order to allow method chaining
         */
        setAriaLabel(ariaLabel: string): this;
    }
}
