import { Document, Schema, Types, model } from 'mongoose';

export interface IReview extends Document {
  movieId: Types.ObjectId;
  authorId: Types.ObjectId;
  rating: number;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>({
  movieId: { type: Schema.Types.ObjectId, ref: 'Movie', required: true, immutable: true },
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
  content: { type: String, required: true, trim: true, maxlength: 5000 },
}, { timestamps: true, versionKey: false });

reviewSchema.index({ movieId: 1, authorId: 1 }, { unique: true });
reviewSchema.index({ movieId: 1, createdAt: -1, _id: -1 });

export const Review = model<IReview>('Review', reviewSchema);
