/**
 * @file ProductCatalog.jsx
 * @description Shop-style product grid: photo tiles with search and "in cart" badges.
 */
import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import InputBase from "@mui/material/InputBase";
import Skeleton from "@mui/material/Skeleton";
import { useTheme, alpha } from "@mui/material/styles";
import SearchRounded from "@mui/icons-material/SearchRounded";
import ConstructionOutlined from "@mui/icons-material/ConstructionOutlined";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import { idOf } from "../../utils/format.js";
import { getProductVisual } from "./orderTrackingConfig.js";

const nameOf = (product) => product?.productName || product?.name || "Product";

const ProductTile = ({ product, inCartQty, onSelect }) => {
  const theme = useTheme();
  const visual = getProductVisual(nameOf(product), theme, product.imageUrl);
  const Icon = visual.Icon;
  const isSelected = Boolean(inCartQty);

  return (
    <Box
      component="button"
      type="button"
      onClick={() => onSelect(product)}
      aria-label={`Select ${nameOf(product)}`}
      sx={{
        all: "unset",
        boxSizing: "border-box",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        borderRadius: "16px",
        border: "1.5px solid",
        borderColor: isSelected
          ? "primary.main"
          : alpha(theme.palette.divider, 0.9),
        bgcolor: "background.paper",
        overflow: "hidden",
        position: "relative",
        boxShadow: isSelected
          ? `0 6px 20px ${alpha(theme.palette.primary.main, 0.16)}`
          : "0 2px 8px rgba(15, 23, 42, 0.05)",
        transition: "all 220ms cubic-bezier(0.4, 0, 0.2, 1)",
        "&:hover": {
          transform: "translateY(-4px)",
          boxShadow: `0 12px 28px ${alpha(theme.palette.primary.main, 0.12)}, 0 4px 12px rgba(0,0,0,0.06)`,
          borderColor: "primary.main",
        },
        "&:hover .tile-img": {
          transform: "scale(1.06)",
        },
        "&:hover .tile-arrow-btn": {
          bgcolor: "primary.main",
          color: "primary.contrastText",
          transform: "translateX(2px)",
        },
        "&:focus-visible": {
          outline: `2px solid ${theme.palette.primary.main}`,
          outlineOffset: "2px",
        },
      }}
    >
      {/* High-res Image Container with 4:3 Aspect Ratio for larger, clearer imagery */}
      <Box
        sx={{
          position: "relative",
          width: "100%",
          aspectRatio: "4 / 3",
          bgcolor: visual.bg || alpha(theme.palette.primary.main, 0.04),
          overflow: "hidden",
        }}
      >
        {visual.image ? (
          <Box
            className="tile-img"
            component="img"
            src={visual.image}
            alt={nameOf(product)}
            loading="lazy"
            sx={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
              transition: "transform 400ms cubic-bezier(0.4, 0, 0.2, 1)",
            }}
          />
        ) : (
          <Stack
            alignItems="center"
            justifyContent="center"
            sx={{ height: "100%", color: visual.accent }}
          >
            <Icon sx={{ fontSize: 60, opacity: 0.8 }} />
          </Stack>
        )}

        {/* Soft gradient bottom vignette overlay for contrast */}
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(0,0,0,0.02) 50%, rgba(0,0,0,0.28) 100%)",
            pointerEvents: "none",
          }}
        />

        {/* Site Visit Tag */}
        {product.requiresSiteVisit ? (
          <Box
            sx={{
              position: "absolute",
              top: 10,
              left: 10,
              display: "inline-flex",
              alignItems: "center",
              gap: 0.5,
              px: 1.1,
              py: 0.45,
              borderRadius: "20px",
              fontSize: "0.7rem",
              fontWeight: 700,
              letterSpacing: "0.02em",
              bgcolor: "rgba(15, 23, 42, 0.78)",
              color: "#ffffff",
              backdropFilter: "blur(6px)",
              boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
            }}
          >
            <ConstructionOutlined sx={{ fontSize: 13 }} /> Site visit
          </Box>
        ) : null}

        {/* In Cart Badge */}
        {isSelected ? (
          <Box
            sx={{
              position: "absolute",
              top: 10,
              right: 10,
              display: "inline-flex",
              alignItems: "center",
              gap: 0.5,
              px: 1.2,
              py: 0.45,
              borderRadius: "20px",
              fontSize: "0.72rem",
              fontWeight: 700,
              bgcolor: "primary.main",
              color: "primary.contrastText",
              boxShadow: "0 3px 10px rgba(0,0,0,0.25)",
              letterSpacing: "0.01em",
            }}
          >
            <CheckCircleRounded sx={{ fontSize: 14 }} />
            {inCartQty} in cart
          </Box>
        ) : null}
      </Box>

      {/* Content & Action Section */}
      <Box
        sx={{
          p: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
          bgcolor: isSelected
            ? alpha(theme.palette.primary.main, 0.04)
            : "background.paper",
          transition: "background-color 200ms ease",
        }}
      >
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            sx={{
              fontSize: "0.95rem",
              fontWeight: 700,
              color: "text.primary",
              lineHeight: 1.3,
              letterSpacing: "-0.01em",
            }}
            noWrap
          >
            {nameOf(product)}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              color: isSelected ? "primary.main" : "text.secondary",
              fontWeight: 500,
              fontSize: "0.75rem",
              display: "block",
              mt: 0.35,
            }}
          >
            {isSelected ? "Tap to edit options" : "Choose options"}
          </Typography>
        </Box>

        {/* Navigation Indicator Button */}
        <Box
          className="tile-arrow-btn"
          sx={{
            width: 32,
            height: 32,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            bgcolor: isSelected
              ? "primary.main"
              : alpha(theme.palette.primary.main, 0.08),
            color: isSelected ? "primary.contrastText" : "primary.main",
            transition: "all 180ms ease",
          }}
        >
          <ArrowForwardRounded sx={{ fontSize: 17 }} />
        </Box>
      </Box>
    </Box>
  );
};

/** Grid of selectable products. `cartQtyByProduct` maps productId → quantity in cart. */
export const ProductCatalog = ({ products, cartQtyByProduct = {}, onSelect, loading = false }) => {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? products.filter((p) => nameOf(p).toLowerCase().includes(q)) : products;
  }, [products, query]);

  return (
    <Stack spacing={2.5}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ sm: "center" }}
        justifyContent="space-between"
        gap={1.5}
      >
        <Box>
          <Typography variant="h3" fontWeight={700}>
            Choose a product
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Tap a product to pick its options and add it to the cart.
          </Typography>
        </Box>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            px: 1.5,
            height: 42,
            minWidth: { sm: 260 },
            border: 1,
            borderColor: "divider",
            borderRadius: "10px",
            bgcolor: "background.paper",
            transition: "border-color 160ms ease, box-shadow 160ms ease",
            "&:focus-within": {
              borderColor: "primary.main",
              boxShadow: (t) => t.palette.shadows.focus,
            },
          }}
        >
          <SearchRounded sx={{ color: "text.secondary", fontSize: 20 }} />
          <InputBase
            fullWidth
            placeholder="Search products"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            inputProps={{ "aria-label": "Search products" }}
            sx={{ fontSize: "14px" }}
          />
        </Box>
      </Stack>

      <Box
        sx={{
          display: "grid",
          gap: 2.25,
          gridTemplateColumns: {
            xs: "repeat(1, 1fr)",
            sm: "repeat(2, 1fr)",
            md: "repeat(3, 1fr)",
          },
        }}
      >
        {loading
          ? Array.from({ length: 4 }, (_, i) => (
              <Skeleton
                key={i}
                variant="rounded"
                sx={{
                  aspectRatio: "4 / 4.2",
                  borderRadius: "16px",
                  height: "auto",
                }}
              />
            ))
          : filtered.map((product) => (
              <ProductTile
                key={idOf(product)}
                product={product}
                inCartQty={cartQtyByProduct[idOf(product)] || 0}
                onSelect={onSelect}
              />
            ))}
      </Box>
      {!loading && !filtered.length ? (
        <Typography color="text.secondary" textAlign="center" sx={{ py: 4 }}>
          No products match “{query}”.
        </Typography>
      ) : null}
    </Stack>
  );
};

export default ProductCatalog;
