import { Document, Schema, Types, model } from 'mongoose';

export interface IMovieEdit extends Document {
  movieId: Types.ObjectId;
  userId: Types.ObjectId;
  username: string;
  change: Record<string, unknown>;
  timestamp: Date;
}

const movieEditSchema = new Schema<IMovieEdit>(
  {
    movieId: {
      type: Schema.Types.ObjectId,
      ref: 'Movie',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Snapshot of the editor's username at edit time (from the verified
    // token), so history stays readable if the user is later removed.
    username: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    change: {
      type: Schema.Types.Mixed,
      required: true,
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    versionKey: false,
    timestamps: false,
  },
);

movieEditSchema.index({ movieId: 1, timestamp: -1 });

export const MovieEdit = model<IMovieEdit>('MovieEdit', movieEditSchema);
