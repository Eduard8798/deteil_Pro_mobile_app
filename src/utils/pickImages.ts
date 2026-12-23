import * as ImagePicker from 'expo-image-picker';

export const pickImages = async (remaining: number): Promise<string[]> => {
    if (remaining < 1) return [];
    const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: remaining > 1,
        selectionLimit: remaining,
        quality: 0.8,
    });
    return result.canceled ? [] : result.assets.slice(0, remaining).map(asset => asset.uri);
};
