import Item from '../models/Item.js';
import Claim from '../models/Claim.js';
import { AppError } from '../utils/AppError.js';
import { uploadImage } from '../utils/cloudinaryUpload.js';

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  date_desc: { date: -1 },
  date_asc: { date: 1 }
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildFilter(query, extra = {}) {
  const filter = { ...extra };

  if (query.q) filter.$text = { $search: query.q };
  if (query.category) filter.category = query.category;
  if (query.location) filter.location = new RegExp(escapeRegex(query.location), 'i');
  if (query.type) filter.type = query.type;
  if (query.status) filter.status = query.status;

  return filter;
}

async function paginateItems(filter, query) {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 12;
  const sort = SORTS[query.sort] || SORTS.newest;

  const [items, total] = await Promise.all([
    Item.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', 'name email'),
    Item.countDocuments(filter)
  ]);

  return {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  };
}

function isAllowed(req, item) {
  return item.owner.toString() === req.user._id.toString() || req.user.role === 'admin';
}

export async function createItem(req, res, next) {
  try {
    const imageUrl = await uploadImage(req.file);
    const { title, category, description, location, date, type } = req.body;

    const item = await Item.create({
      title,
      category,
      description,
      location,
      date: new Date(date),
      type,
      imageUrl,
      owner: req.user._id
    });

    res.status(201).json({ success: true, data: { item } });
  } catch (error) {
    next(error);
  }
}

export async function listItems(req, res, next) {
  try {
    const result = await paginateItems(buildFilter(req.query), req.query);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function listMyItems(req, res, next) {
  try {
    const result = await paginateItems(buildFilter(req.query, { owner: req.user._id }), req.query);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getItem(req, res, next) {
  try {
    const item = await Item.findById(req.params.id).populate('owner', 'name email');
    if (!item) {
      throw new AppError(404, 'Item not found', 'NOT_FOUND');
    }
    res.status(200).json({ success: true, data: { item } });
  } catch (error) {
    next(error);
  }
}

export async function updateItem(req, res, next) {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      throw new AppError(404, 'Item not found', 'NOT_FOUND');
    }
    if (!isAllowed(req, item)) {
      throw new AppError(403, 'You can only edit your own listings', 'FORBIDDEN');
    }

    const fields = ['title', 'category', 'description', 'location', 'date', 'type'];
    const supplied = fields.filter((field) => req.body[field] !== undefined);
    if (!supplied.length && !req.file) {
      throw new AppError(422, 'Provide at least one field to update', 'VALIDATION_ERROR');
    }

    for (const field of supplied) {
      item[field] = field === 'date' ? new Date(req.body[field]) : req.body[field];
    }
    if (req.file) {
      item.imageUrl = await uploadImage(req.file);
    }

    await item.save();
    res.status(200).json({ success: true, data: { item } });
  } catch (error) {
    next(error);
  }
}

export async function deleteItem(req, res, next) {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      throw new AppError(404, 'Item not found', 'NOT_FOUND');
    }
    if (!isAllowed(req, item)) {
      throw new AppError(403, 'You can only delete your own listings', 'FORBIDDEN');
    }

    await Claim.deleteMany({ item: item._id });
    await item.deleteOne();

    res.status(200).json({ success: true, data: { message: 'Item deleted' } });
  } catch (error) {
    next(error);
  }
}
