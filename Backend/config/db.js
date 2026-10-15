import mongoose from "mongoose";

const connectDB = async () => {
  const uri = process.env.MONGO_URI?.trim();
  const isMongoUri =
    typeof uri === "string" &&
    (uri.startsWith("mongodb://") || uri.startsWith("mongodb+srv://"));

  if (!isMongoUri) {
    throw new Error("MONGO_URI is missing or is not a valid MongoDB connection string.");
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log("DB IS CONNECTED");
};

export default connectDB;
