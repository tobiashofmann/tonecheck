import { PropertyBindingInfo } from "sap/ui/base/ManagedObject";
import { $ControlSettings } from "sap/ui/core/Control";

declare module "./DriverBands" {

    /**
     * Interface defining the settings object used in constructor calls
     */
    interface $DriverBandsSettings extends $ControlSettings {
        bands?: (object | null) | PropertyBindingInfo | `{${string}}`;
        ariaLabel?: string | PropertyBindingInfo;
        activeText?: string | PropertyBindingInfo;
    }

    export default interface DriverBands {

        // property: bands

        /**
         * Gets current value of property "bands".
         *
         * Default value is: []
         * @returns Value of property "bands"
         */
        getBands(): object | null;

        /**
         * Sets a new value for property "bands".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: []
         * @param [bands=[]] New value for property "bands"
         * @returns Reference to "this" in order to allow method chaining
         */
        setBands(bands: object | null): this;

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

        // property: activeText

        /**
         * Gets current value of property "activeText".
         *
         * Default value is: ""
         * @returns Value of property "activeText"
         */
        getActiveText(): string;

        /**
         * Sets a new value for property "activeText".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: ""
         * @param [activeText=""] New value for property "activeText"
         * @returns Reference to "this" in order to allow method chaining
         */
        setActiveText(activeText: string): this;
    }
}
