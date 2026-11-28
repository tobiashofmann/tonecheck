import { PropertyBindingInfo } from "sap/ui/base/ManagedObject";
import { $ControlSettings } from "sap/ui/core/Control";

declare module "./Waveform" {

    /**
     * Interface defining the settings object used in constructor calls
     */
    interface $WaveformSettings extends $ControlSettings {
        path?: string | PropertyBindingInfo;
        variant?: string | PropertyBindingInfo;
        ariaLabel?: string | PropertyBindingInfo;
    }

    export default interface Waveform {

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

        // property: variant

        /**
         * Gets current value of property "variant".
         *
         * Default value is: "envelope"
         * @returns Value of property "variant"
         */
        getVariant(): string;

        /**
         * Sets a new value for property "variant".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: "envelope"
         * @param [variant="envelope"] New value for property "variant"
         * @returns Reference to "this" in order to allow method chaining
         */
        setVariant(variant: string): this;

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
