import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useText } from "@/lib/i18n";
import { setMode, useMode, type Mode } from "@/lib/theme";
import { VIEW_TEXT } from "@/lib/viewText";

const ICON = { light: Sun, dark: Moon, auto: Monitor } as const;

/** Light / dark / auto, in the shared text table so every page labels it the same. */
export function ThemeToggle() {
  const mode = useMode();
  const Icon = ICON[mode];
  const t = useText(VIEW_TEXT);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t.theme}>
          <Icon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-36">
        <DropdownMenuRadioGroup value={mode} onValueChange={(v) => setMode(v as Mode)}>
          <DropdownMenuRadioItem value="light"><Sun /> {t.light}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark"><Moon /> {t.dark}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="auto"><Monitor /> {t.auto}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
