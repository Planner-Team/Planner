import { log } from 'console';
import { useMemo } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';

export type ShortcutCommand = {
  execute: () => void;
  allowRepeat?: boolean;
  canExecute?: () => boolean;
};

export type ShortcutBindings<Action extends string> = Readonly<
  Record<string, Action>
>;

export type ShortcutCommands<Action extends string> = Readonly<
  Record<Action, ShortcutCommand>
>;

type ShortcutOptions = {
  enabled?: boolean;
  scopes?: string | string[];
};

export function useShortcutBindings<
  Action extends string,
  Element extends HTMLElement = HTMLDivElement,
>(
  bindings: ShortcutBindings<Action>,
  commands: ShortcutCommands<Action>,
  { enabled = true, scopes }: ShortcutOptions = {},
) {
  const keys = useMemo(() => Object.keys(bindings), [bindings]);

  return useHotkeys<Element>(
    keys,
    (event, { hotkey }) => {
      console.log('hotkey receiced', hotkey);

      const action = bindings[hotkey];
      console.log('resolved action', action);

      if (!action) return;

      const command = commands[action];
      console.log('resolved command', command);

      if (!command) return;

      if (command.canExecute && !command.canExecute()) return;
+
      event.preventDefault();

      if (event.repeat && !command.allowRepeat) return;

      command.execute();
    },
    {
      enabled,
      scopes,
      enableOnFormTags: false,
      enableOnContentEditable: false,
      ignoreEventWhen: (event) => event.defaultPrevented || event.isComposing,
    },
    [bindings, commands],
  );
}
