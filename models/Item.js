import { Schema, model } from 'mongoose';

export const CATEGORIES = [
  'electronics',
  'books',
  'id-cards',
  'keys',
  'clothing',
  'bottles',
  'accessories',
  'other'
];

const itemSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title must be at most 120 characters']
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: CATEGORIES,
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description must be at most 2000 characters']
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [120, 'Location must be at most 120 characters']
    },
    date: {
      type: Date,
      required: [true, 'Date is required']
    },
    type: {
      type: String,
      required: [true, 'Type is required'],
      enum: ['lost', 'found']
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true
    },
    status: {
      type: String,
      enum: ['open', 'resolved'],
      default: 'open'
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: true }
);

itemSchema.index({ title: 'text', description: 'text' });
itemSchema.index({ createdAt: -1 });

itemSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

export default model('Item', itemSchema);
