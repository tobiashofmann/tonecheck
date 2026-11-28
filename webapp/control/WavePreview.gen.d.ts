import { PropertyBindingInfo } from "sap/ui/base/ManagedObject";
import { $ControlSettings } from "sap/ui/core/Control";

declare module "./WavePreview" {

    /**
     * Interface defining the settings object used in constructor calls
     */
    interface $WavePreviewSettings extends $ControlSettings {
        frequency?: number | PropertyBindingInfo | `{${string}}`;
        wave?: string | PropertyBindingInfo;
        volume?: number | PropertyBindingInfo | `{${string}}`;
        active?: boolean | PropertyBindingInfo | `{${string}}`;
        ariaLabel?: string | PropertyBindingInfo;
    }

    export default interface WavePreview {

        // property: frequency

        /**
         * Gets current value of property "frequency".
         *
         * Default value is: 440
         * @returns Value of property "frequency"
         */
        getFrequency(): number;

        /**
         * Sets a new value for property "frequency".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: 440
         * @param [frequency=440] New value for property "frequency"
         * @returns Reference to "this" in order to allow method chaining
         */
        setFrequency(frequency: number): this;

        // property: wave

        /**
         * Gets current value of property "wave".
         *
         * Default value is: "sine"
         * @returns Value of property "wave"
         */
        getWave(): string;

        /**
         * Sets a new value for property "wave".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: "sine"
         * @param [wave="sine"] New value for property "wave"
         * @returns Reference to "this" in order to allow method chaining
         */
        setWave(wave: string): this;

        // property: volume

        /**
         * Gets current value of property "volume".
         *
         * Default value is: 30
         * @returns Value of property "volume"
         */
        getVolume(): number;

        /**
         * Sets a new value for property "volume".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: 30
         * @param [volume=30] New value for property "volume"
         * @returns Reference to "this" in order to allow method chaining
         */
        setVolume(volume: number): this;

        // property: active

        /**
         * Gets current value of property "active".
         *
         * Default value is: false
         * @returns Value of property "active"
         */
        getActive(): boolean;

        /**
         * Sets a new value for property "active".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: false
         * @param [active=false] New value for property "active"
         * @returns Reference to "this" in order to allow method chaining
         */
        setActive(active: boolean): this;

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
