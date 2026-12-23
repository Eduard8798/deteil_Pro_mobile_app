import { File } from 'expo-file-system';
import { fetch } from 'expo/fetch';

const CLOUD_NAME = 'druvfoz4x';
const UPLOAD_PRESET = 'deteiling_pro_mobile';

export const uploadImageToCloudinary = async (
    uri: string,
): Promise<string> => {
    const file = new File(uri);
    const formData = new FormData();

    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
        {
            method: 'POST',
            body: formData,
        },
    );

    const data = await response.json();

    if (!response.ok || !data?.secure_url) {
        throw new Error(
            data?.error?.message || 'Image upload failed'
        );
    }

    return data.secure_url;
};