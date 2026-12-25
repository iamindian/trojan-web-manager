import { useState, useEffect, useRef, useCallback } from "react";
import { Link as RouterLink, useNavigate, useOutletContext } from "react-router-dom";
import { FixedSizeList as List } from "react-window";
import AutoSizer from "react-virtualized-auto-sizer";
import InfiniteLoader from "react-window-infinite-loader";
import axios from "axios";
import moment from "moment";
import { Alert, Box, Button, IconButton, Link, TextField, Toolbar, Tooltip, Typography } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { deleteUserById } from "../api/userService";
import DeleteUserDialog from "../components/DeleteUserDialog";
import { useI18n } from "../i18n/I18nContext";

const prefix = import.meta.env.VITE_API_PREFIX;
const columns = "80px minmax(180px, 1fr) 120px 160px 180px 96px";
const rowStyle = { display: "grid", gridTemplateColumns: columns, alignItems: "center" };
const cellStyle = { px: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
const columnDefs = [
    { key: "id", align: "left" },
    { key: "username", align: "left" },
    { key: "quota", align: "right" },
    { key: "start", align: "left" },
    { key: "duration", align: "right" },
    { key: "actions", align: "center" },
];

function formatDate(value, locale) {
    if (!value) return "--";
    const parsed = moment(value);
    if (!parsed.isValid()) return "--";
    if (locale === "en") return parsed.format("MMM Do YY");
    return new Intl.DateTimeFormat(locale, {
        year: "numeric",
        month: "short",
        day: "numeric",
    }).format(parsed.toDate());
}

// Runtime prop validation is not used for this internal component.
// eslint-disable-next-line react/prop-types
function UsersTable({ username }) {
    const { locale, t } = useI18n();
    const navigate = useNavigate();
    const { openAlert } = useOutletContext();
    const [users, setUsers] = useState([]);
    const [total, setTotal] = useState(null);
    const [error, setError] = useState("");
    const [scrollbarWidth, setScrollbarWidth] = useState(0);
    const [userToDelete, setUserToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");
    const loadedUsers = useRef([]);
    const pending = useRef(null);
    const controller = useRef(null);
    const loader = useRef(null);
    const hasNextPage = !error && (total === null || users.length < total);
    const itemCount = hasNextPage ? users.length + 1 : users.length;
    const isItemLoaded = index => index < users.length;
    const measureScrollbar = useCallback(element => {
        if (element) setScrollbarWidth(element.offsetWidth - element.clientWidth);
    }, []);

    const loadMoreItems = useCallback(() => {
        if (pending.current) return pending.current;
        const requestController = new AbortController();
        controller.current = requestController;
        pending.current = axios.get(`${prefix}/users`, {
            params: { offset: loadedUsers.current.length, limit: 25, username },
            signal: requestController.signal,
        }).then(({ data }) => {
            if (requestController.signal.aborted) return;
            if (data.error) throw new Error(data.error);
            loadedUsers.current = [...loadedUsers.current, ...data.users];
            setUsers(loadedUsers.current);
            setTotal(data.users.length ? data.total : loadedUsers.current.length);
        }).catch(error => {
            if (!requestController.signal.aborted) {
                setError(error.response?.data?.error || error.message);
            }
        }).finally(() => {
            if (controller.current === requestController) pending.current = null;
        });
        return pending.current;
    }, [username]);

    useEffect(() => () => controller.current?.abort(), []);

    const handleDeleteConfirm = async () => {
        if (!userToDelete) return;
        setDeleting(true);
        setDeleteError("");
        try {
            await deleteUserById(userToDelete.id);
            controller.current?.abort();
            pending.current = null;
            loadedUsers.current = loadedUsers.current.filter(item => item.id !== userToDelete.id);
            setUsers(loadedUsers.current);
            setTotal(prev => (prev === null ? null : Math.max(0, prev - 1)));
            loader.current?.resetloadMoreItemsCache();
            const deletedUsername = userToDelete.username;
            setUserToDelete(null);
            openAlert(t("deleteUser.success", { username: deletedUsername }));
        } catch (err) {
            setDeleteError(err.response?.data?.error || t("deleteUser.error"));
        } finally {
            setDeleting(false);
        }
    };

    // React Window supplies these component props.
    // eslint-disable-next-line react/prop-types
    const Row = ({ index, style }) => {
        const user = users[index];
        if (!user) {
            return <Box role="row" style={style}><Box role="cell" sx={cellStyle}>{t("users.loading")}</Box></Box>;
        }
        return (
            <Box role="row" aria-rowindex={index + 2} style={style}
                onClick={() => navigate(`/admin/${user.id}`)}
                sx={{ ...rowStyle, cursor: "pointer", borderBottom: 1, borderColor: "divider",
                    "&:hover": { bgcolor: "action.hover" } }}>
                <Box role="cell" sx={cellStyle}>{user.id}</Box>
                <Box role="cell" sx={cellStyle}>
                    <Link component={RouterLink} to={`/admin/${user.id}`}
                        onClick={event => event.stopPropagation()} title={user.username}>
                        {user.username}
                    </Link>
                </Box>
                <Box role="cell" sx={{ ...cellStyle, textAlign: "right" }}>{user.quota}</Box>
                <Box role="cell" sx={cellStyle}>
                    {formatDate(user.start, locale)}
                </Box>
                <Box role="cell" sx={{ ...cellStyle, textAlign: "right" }}>{user.delta}</Box>
                <Box role="cell" sx={{ ...cellStyle, display: "flex", justifyContent: "center" }}>
                    <Tooltip title={t("deleteUser.confirm")}>
                        <IconButton
                            size="small"
                            color="error"
                            aria-label={t("users.deleteActionAriaLabel", { username: user.username })}
                            onClick={event => {
                                event.stopPropagation();
                                setDeleteError("");
                                setUserToDelete(user);
                            }}
                        >
                            <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </Box>
            </Box>
        );
    };

    return (
        <>
            {error && (
                <Alert severity="error" action={
                    <Button color="inherit" onClick={() => {
                        setError("");
                        loader.current?.resetloadMoreItemsCache();
                        loadMoreItems();
                    }}>{t("users.retry")}</Button>
                }>{error}</Alert>
            )}
            <Box sx={{ flex: 1, minHeight: 0, overflowX: "auto" }}>
                <Box role="table" aria-label={t("users.tableAriaLabel")} aria-colcount={columnDefs.length}
                    aria-rowcount={total === null ? -1 : total + 1}
                    sx={{ minWidth: 836, height: "100%", display: "flex", flexDirection: "column" }}>
                    <Box role="rowgroup">
                        <Box role="row" sx={{ ...rowStyle, height: 40, fontWeight: "bold",
                            borderBottom: 1, borderColor: "divider", pr: `${scrollbarWidth}px` }}>
                            {columnDefs.map(({ key, align }) => (
                                <Box key={key} role="columnheader"
                                    sx={{ ...cellStyle, textAlign: align }}>
                                    {t(`users.columns.${key}`)}
                                </Box>
                            ))}
                        </Box>
                    </Box>
                    <Box role="rowgroup" sx={{ flex: 1, minHeight: 0 }}>
                        {!hasNextPage && !error && users.length === 0 ? (
                            <Typography sx={{ p: 2 }}>{t("users.empty")}</Typography>
                        ) : (
                            <AutoSizer>
                                {({ height, width }) => (
                                    <InfiniteLoader ref={loader} isItemLoaded={isItemLoaded}
                                        itemCount={itemCount} loadMoreItems={loadMoreItems}>
                                        {({ onItemsRendered, ref }) => (
                                            <List ref={ref} className="List" height={height} width={width}
                                                itemCount={itemCount} itemSize={40} onItemsRendered={onItemsRendered}
                                                outerRef={measureScrollbar} style={{ scrollbarGutter: "stable" }}>
                                                {Row}
                                            </List>
                                        )}
                                    </InfiniteLoader>
                                )}
                            </AutoSizer>
                        )}
                    </Box>
                </Box>
            </Box>
            <DeleteUserDialog
                open={Boolean(userToDelete)}
                username={userToDelete?.username}
                deleting={deleting}
                error={deleteError}
                onCancel={() => {
                    if (!deleting) {
                        setUserToDelete(null);
                        setDeleteError("");
                    }
                }}
                onConfirm={handleDeleteConfirm}
            />
        </>
    );
}

function Users() {
    const { t } = useI18n();
    const [search, setSearch] = useState("");
    const [username, setUsername] = useState("");
    useEffect(() => {
        const timer = setTimeout(() => setUsername(search), 300);
        return () => clearTimeout(timer);
    }, [search]);
    return (
        <Box sx={{ position: "fixed", inset: 0, display: "flex", flexDirection: "column" }}>
            <Toolbar />
            <Box sx={{ p: 2 }}>
                <TextField fullWidth size="small" label={t("users.searchLabel")} value={search}
                    onChange={event => setSearch(event.target.value)}
                    helperText={t("users.searchHelper")}
                />
            </Box>
            <UsersTable key={username} username={username} />
        </Box>
    );
}

export function Component() {
    return <Users />;
}
Component.displayName = "Users";
