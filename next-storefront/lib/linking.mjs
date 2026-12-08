// Loads the automatic internal-link targets: indexable categories with products, indexable brands and site tools.
import {loadBrands,loadCategories,loadProducts} from './store.mjs';import {indexableBrands,indexableCategories} from './sitemaps.mjs';import {linkTargets} from './autolink.mjs';
export async function loadLinkTargets(){try{const [categories,products,brands]=await Promise.all([loadCategories(),loadProducts(),loadBrands()]);return linkTargets({categories:indexableCategories(categories,products),brands:indexableBrands(products,brands)})}catch{return []}}
