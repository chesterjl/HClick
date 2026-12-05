// server/app/service/ProductService.js
const Category = require('../models/Category');
const Brand = require('../models/Brand');
const Product = require('../models/Product');
const Preorder = require('../models/Preorder');
const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const Supplier = require('../models/Supplier');
const StockMovement = require('../models/StockMovement');

const ApiError = require('../utils/ApiError');
const { assertId } = require('../utils/IdUtil');
const { uploadBuffer, deleteImage } = require('../utils/CloudinaryUtil');

const IMAGE_FOLDER = 'hclick';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const assertCategoryExists = async (id) => {
  if (id && !(await Category.exists({ _id: id }))) throw new ApiError(400, 'Category does not exist');

};

const assertBrandExists = async (id) => {
  if (id && !(await Brand.exists({ _id: id }))) throw new ApiError(400, 'Brand does not exist');
};

const assertSupplierExists = async (id) => {
  if (id && !(await Supplier.exists({ _id: id }))) throw new ApiError(400, 'Supplier does not exist');
};

const getProducts = async (query) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const { search, categoryId, brandId, supplierId, lowStock } = query;

  const filter = {};
  if (categoryId) filter.categoryId = categoryId;
  if (brandId) filter.brandId = brandId;
  if (supplierId) filter.supplierId = supplierId;
  if (lowStock === 'true') filter.$expr = { $lte: ['$stock', '$reorderLevel'] };
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { sku: regex }];
  }

  const [data, total] = await Promise.all([
    Product.find(filter)
      .populate('categoryId', 'name')
      .populate('brandId', 'name')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return { data, page, limit, total, totalPages: Math.ceil(total / limit) };
};

const getProductById = async (id) => {
  assertId(id, 'product id');
  const product = await Product.findById(id).populate('categoryId', 'name').populate('brandId', 'name');
  if (!product) throw new ApiError(404, 'Product not found.');
  return product;
};

// body is validated by zod, so it can't contain imageUrl/imagePublicId; those only come from Cloudinary
const createProduct = async (body, file) => {
  await assertCategoryExists(body.categoryId);
  await assertBrandExists(body.brandId);
  await assertSupplierExists(body.supplierId);

  const image = file ? await uploadBuffer(file.buffer, IMAGE_FOLDER) : {};
  try {
    return await Product.create({ ...body, supplierId: body.supplierId || undefined, ...image })
  } catch (err) {
    await deleteImage(image.imagePublicId); // don't leave an orphaned upload if the DB save fails
    throw err;
  }
};

const updateProduct = async (id, body, file) => {
  assertId(id, 'product id');
  await assertCategoryExists(body.categoryId);
  await assertBrandExists(body.brandId);
  await assertSupplierExists(body.supplierId);

  // findById + save (instead of findByIdAndUpdate) because we need the old imagePublicId
  const product = await Product.findById(id);
  if (!product) throw new ApiError(404, 'Product not found.');

  const oldPublicId = product.imagePublicId;
  const image = file ? await uploadBuffer(file.buffer, IMAGE_FOLDER) : {};
  try {
    const { supplierId, ...rest } = body;
    product.set({ ...rest, ...image });
    if (supplierId !== undefined) product.supplierId = supplierId || undefined; // '' removes it
    await product.save(); // save() runs schema validators
  } catch (err) {
    await deleteImage(image.imagePublicId);
    throw err;
  }

  if (file) await deleteImage(oldPublicId); // remove the old image only after the new one is saved
  return product;
};

const deleteProduct = async (id) => {
  assertId(id, 'product id');
  if (await Preorder.exists({ status: 'pending', 'items.productId': id })) {
    throw new ApiError(409, 'Cannot delete: product is in a pending preorder. Set it inactive instead.');
  }

  const q = { 'items.productId': id };
  if ((await Sale.exists(q)) || (await Purchase.exists(q))) {
    throw new ApiError(409, 'Cannot delete: product has sales or purchase history. Set it inactive instead.');
  }

  const product = await Product.findByIdAndDelete(id);
  await StockMovement.deleteMany({ productId: id });
  if (!product) throw new ApiError(404, 'Product not found.');

  await deleteImage(product.imagePublicId);
  return product;
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };