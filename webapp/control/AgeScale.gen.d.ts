import { PropertyBindingInfo } from "sap/ui/base/ManagedObject";
import { $ControlSettings } from "sap/ui/core/Control";

declare module "./AgeScale" {

    /**
     * Interface defining the settings object used in constructor calls
     */
    interface $AgeScaleSettings extends $ControlSettings {
        items?: (object | null) | PropertyBindingInfo | `{${string}}`;
        ariaLabel?: string | PropertyBindingInfo;
    }

    export default interface AgeScale {

        // property: items

        /**
         * Gets current value of property "items".
         *
         * Default value is: []
         * @returns Value of property "items"
         */
        getItems(): object | null;

        /**
         * Sets a new value for property "items".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: []
         * @param [items=[]] New value for property "items"
         * @returns Reference to "this" in order to allow method chaining
         */
        setItems(items: object | null): this;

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
