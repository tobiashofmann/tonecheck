import Event from "sap/ui/base/Event";
import Control from "sap/ui/core/Control";
import { PropertyBindingInfo } from "sap/ui/base/ManagedObject";
import { $ControlSettings } from "sap/ui/core/Control";

declare module "./ChannelPicker" {

    /**
     * Interface defining the settings object used in constructor calls
     */
    interface $ChannelPickerSettings extends $ControlSettings {
        selectedKey?: string | PropertyBindingInfo;
        items?: (object | null) | PropertyBindingInfo | `{${string}}`;
        ariaLabelledBy?: Control | string | (Control | string)[];
        change?: (event: ChannelPicker$ChangeEvent) => void;
    }

    export default interface ChannelPicker {

        // property: selectedKey

        /**
         * Gets current value of property "selectedKey".
         *
         * Default value is: "B"
         * @returns Value of property "selectedKey"
         */
        getSelectedKey(): string;

        /**
         * Sets a new value for property "selectedKey".
         *
         * When called with a value of "null" or "undefined", the default value of the property will be restored.
         *
         * Default value is: "B"
         * @param [selectedKey="B"] New value for property "selectedKey"
         * @returns Reference to "this" in order to allow method chaining
         */
        setSelectedKey(selectedKey: string): this;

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

        // association: ariaLabelledBy

        /**
         * Returns array of IDs of the elements which are the current targets of the association "ariaLabelledBy".
         */
        getAriaLabelledBy(): string[];

        /**
         * Adds some ariaLabelledBy into the association "ariaLabelledBy".
         *
         * @param ariaLabelledBy The ariaLabelledBy to add; if empty, nothing is inserted
         * @returns Reference to "this" in order to allow method chaining
         */
        addAriaLabelledBy(ariaLabelledBy: string | Control): this;

        /**
         * Removes an ariaLabelledBy from the association named ariaLabelledBy.
         *
         * @param ariaLabelledBy The ariaLabelledBy to be removed or its index or ID
         * @returns The removed ariaLabelledBy or "null"
         */
        removeAriaLabelledBy(ariaLabelledBy: number | string | Control): string;

        /**
         * Removes all the controls in the association named ariaLabelledBy.
         *
         * @returns An array of the removed elements (might be empty)
         */
        removeAllAriaLabelledBy(): string[];

        // event: change

        /**
         * Attaches event handler "fn" to the "change" event of this "ChannelPicker".
         *
         * When called, the context of the event handler (its "this") will be bound to "oListener" if specified,
         * otherwise it will be bound to this "ChannelPicker" itself.
         *
         * @param fn The function to be called when the event occurs
         * @param listener Context object to call the event handler with. Defaults to this "ChannelPicker" itself
         *
         * @returns Reference to "this" in order to allow method chaining
         */
        attachChange(fn: (event: ChannelPicker$ChangeEvent) => void, listener?: object): this;

        /**
         * Attaches event handler "fn" to the "change" event of this "ChannelPicker".
         *
         * When called, the context of the event handler (its "this") will be bound to "oListener" if specified,
         * otherwise it will be bound to this "ChannelPicker" itself.
         *
         * @param data An application-specific payload object that will be passed to the event handler along with the event object when firing the event
         * @param fn The function to be called when the event occurs
         * @param listener Context object to call the event handler with. Defaults to this "ChannelPicker" itself
         *
         * @returns Reference to "this" in order to allow method chaining
         */
        attachChange<CustomDataType extends object>(data: CustomDataType, fn: (event: ChannelPicker$ChangeEvent, data: CustomDataType) => void, listener?: object): this;

        /**
         * Detaches event handler "fn" from the "change" event of this "ChannelPicker".
         *
         * The passed function and listener object must match the ones used for event registration.
         *
         * @param fn The function to be called, when the event occurs
         * @param listener Context object on which the given function had to be called
         * @returns Reference to "this" in order to allow method chaining
         */
        detachChange(fn: (event: ChannelPicker$ChangeEvent) => void, listener?: object): this;

        /**
         * Fires event "change" to attached listeners.
         *
         * @param parameters Parameters to pass along with the event
         * @param [mParameters.key]
         *
         * @returns Reference to "this" in order to allow method chaining
         */
        fireChange(parameters?: ChannelPicker$ChangeEventParameters): this;
    }

    /**
     * Interface describing the parameters of ChannelPicker's 'change' event.
     */
    export interface ChannelPicker$ChangeEventParameters {
        key?: string;
    }

    /**
     * Type describing the ChannelPicker's 'change' event.
     */
    export type ChannelPicker$ChangeEvent = Event<ChannelPicker$ChangeEventParameters>;
}
