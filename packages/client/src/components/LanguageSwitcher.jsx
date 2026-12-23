import { useState } from "react";
import { Box, Button, ListItemIcon, ListItemText, Menu, MenuItem } from "@mui/material";
import LanguageIcon from "@mui/icons-material/Language";
import CheckIcon from "@mui/icons-material/Check";
import { useI18n } from "../i18n/I18nContext";

function LanguageSwitcher() {
  const { locale, locales, setLocale, t } = useI18n();
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);
  const current = locales.find((item) => item.code === locale) || locales[0];

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleSelect = (code) => {
    setLocale(code);
    handleClose();
  };

  return (
    <>
      <Button
        color="inherit"
        aria-label={t("language.selectorAriaLabel")}
        aria-controls={open ? "menu-language" : undefined}
        aria-haspopup="true"
        aria-expanded={open ? "true" : undefined}
        startIcon={<LanguageIcon />}
        onClick={(event) => setAnchorEl(event.currentTarget)}
        sx={{ textTransform: "none", whiteSpace: "nowrap", minWidth: "auto" }}
      >
        <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
          {current.label}
        </Box>
        <Box component="span" sx={{ display: { xs: "inline", sm: "none" } }}>
          {current.shortLabel}
        </Box>
      </Button>
      <Menu
        id="menu-language"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
      >
        {locales.map((item) => (
          <MenuItem
            key={item.code}
            selected={item.code === locale}
            onClick={() => handleSelect(item.code)}
          >
            <ListItemIcon sx={{ minWidth: 28 }}>
              {item.code === locale ? <CheckIcon fontSize="small" /> : null}
            </ListItemIcon>
            <ListItemText>{item.label}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

export default LanguageSwitcher;
