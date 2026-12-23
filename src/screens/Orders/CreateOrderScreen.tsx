import {
    Alert, Image, KeyboardAvoidingView,
    Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View
} from "react-native";
import {AppNavigationProp} from "../../navigation/types/types";
import {useCreateOrderMutation} from "../../store/endpoints/orderApi";
import {useRef, useState} from "react";
import {uploadImageToCloudinary} from "../../services/cloudinary";
import {takePhoto} from "../../utils/takePhoto";
import {Dropdown} from 'react-native-element-dropdown';
import {useAppSelector} from "../../store/storeHooks";


import {orderErrorMessage} from "../../utils/orderError";
import {pickImages} from "../../utils/pickImages";

const MAX_PHOTOS = 3;

interface ICreateOrderScreenProps {
    navigation: AppNavigationProp;
}

const CreateOrderScreen = ({navigation}: ICreateOrderScreenProps) => {
    const [createOrder] = useCreateOrderMutation();
    const [photoUris, setPhotoUris] = useState<string[]>([]);
    const [isCreating, setIsCreating] = useState(false);
    const [isPicking, setIsPicking] = useState(false);
    const uploaded = useRef(new Map<string, string>());
    const busy = isCreating || isPicking;
    const canAdd = !busy && photoUris.length < MAX_PHOTOS;
    const [message, setMessage] = useState<string>('');

    const mode = useAppSelector(
        state => state.theme.mode
    );

    const addPhotos = async (source: 'camera' | 'gallery') => {
        if (!canAdd) return;
        setIsPicking(true);
        try {
            const uris = source === 'camera'
                ? [await takePhoto()].filter((uri): uri is string => !!uri)
                : await pickImages(MAX_PHOTOS - photoUris.length);
            setPhotoUris(current => [...current, ...uris].slice(0, MAX_PHOTOS));
        } catch {
            Alert.alert('Photos unavailable', 'Check photo permissions and try again.');
        } finally {
            setIsPicking(false);
        }
    };

    const handleCreateOrder = async () => {
        const finalMessage = message.trim();

        if (busy) return;
        if (!photoUris.length) {
            Alert.alert('Error', 'Please add a photo first');
            return;
        }

        if (!finalMessage) {
            Alert.alert('Error', 'Select a service or enter a description');
            return;
        }
        let stage: 'Cloudinary' | 'Order API' = 'Cloudinary';
        setIsCreating(true);
        try {
            const uploads = await Promise.allSettled(photoUris.map(async uri => {
                const cached = uploaded.current.get(uri);
                if (cached) return cached;
                const url = await uploadImageToCloudinary(uri);
                uploaded.current.set(uri, url);
                return url;
            }));
            const urls = uploads.map(result => {
                if (result.status === 'rejected') throw result.reason;
                return result.value;
            });
            stage = 'Order API';
            await createOrder({message: finalMessage, photo_urls: urls}).unwrap();
        } catch (error) {
            Alert.alert('Could not create order', orderErrorMessage(stage, error));
            return;
        } finally {
            setIsCreating(false);
        }
        navigation.goBack();
    };

    const data = [
        {label: 'Paint protection film application', value: 'ppf'},
        {label: 'Vacuuming service', value: 'vacuuming'},
        {label: 'Window tinting', value: 'window_tinting'},
        {label: 'Ceramic coating', value: 'ceramic_coating'},
        {label: 'Interior detailing', value: 'interior_detailing'},
        {label: 'Polishing', value: 'polishing'},
    ];

    return (
        <SafeAreaView style={mode ? styles.safeArea : styles.safeAreaBlack}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    contentContainerStyle={mode ? styles.scrollContent : styles.scrollContentBlack}
                    keyboardShouldPersistTaps="handled"
                >
                    <Pressable
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                    >
                        <Text style={styles.backButtonText}>‹ Back</Text>
                    </Pressable>
                    <View style={styles.header}>
                        <Text style={mode ? styles.headerTitle : styles.headerTitleBlack}>Create Order</Text>
                        <Text style={mode ? styles.subtitle : styles.subtitleBlack}>
                            Tell us what your car needs
                        </Text>
                    </View>

                    <View style={styles.photoCard}>
                        <Text style={styles.photoSubtitle}>
                            Vehicle photos ({photoUris.length}/{MAX_PHOTOS}) · At least 1 required
                        </Text>
                        <View style={styles.photoRow}>
                            {photoUris.map((uri, index) => (
                                <View key={index} style={styles.thumbnail}>
                                    <Image source={{uri}} style={styles.preview} />
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel={`Remove photo ${index + 1}`}
                                        disabled={busy}
                                        hitSlop={6}
                                        style={styles.remove}
                                        onPress={() => setPhotoUris(current => current.filter((_, i) => i !== index))}
                                    >
                                        <Text style={styles.removeText}>×</Text>
                                    </Pressable>
                                </View>
                            ))}
                        </View>
                        {photoUris.length < MAX_PHOTOS && (
                            <View style={styles.photoRow}>
                                <Pressable disabled={!canAdd} onPress={() => addPhotos('camera')}>
                                    <Text style={styles.photoTitle}>Camera</Text>
                                </Pressable>
                                <Pressable disabled={!canAdd} onPress={() => addPhotos('gallery')}>
                                    <Text style={styles.photoTitle}>Gallery</Text>
                                </Pressable>
                            </View>
                        )}
                    </View>

                    <View style={styles.section}>
                        <Text style={mode ? styles.sectionTitle : styles.sectionTitleBlack}>
                            Service
                        </Text>

                        <View style={styles.dropdownContainer}>
                            <Dropdown
                                disable={isCreating}
                                style={styles.dropdown}
                                placeholder="Choose a service"
                                data={data}
                                labelField="label"
                                valueField="value"
                                value={message}
                                onChange={item => setMessage(item.value)}
                                placeholderStyle={styles.placeholder}
                                selectedTextStyle={styles.selectedText}
                                itemTextStyle={styles.itemText}
                            />
                        </View>

                        <View style={styles.orContainer}>
                            <View style={styles.separator} />
                            <Text style={styles.orText}>OR</Text>
                            <View style={styles.separator} />
                        </View>

                        <Text style={mode ? styles.sectionTitle : styles.sectionTitleBlack}>
                            Additional details
                        </Text>

                        <TextInput
                            editable={!isCreating}
                            style={styles.descriptionInput}
                            placeholder="Describe the service you need..."
                            placeholderTextColor="#8E8E93"
                            value={message}
                            onChangeText={setMessage}
                            multiline
                            textAlignVertical="top"
                        />
                    </View>
                </ScrollView>

                <View style={mode ? styles.footer : styles.footerBlack}>
                    <Pressable
                        style={({ pressed }) => [
                            styles.createButton,
                            pressed && styles.createButtonPressed,
                            busy && styles.createButtonDisabled,
                        ]}
                        disabled={busy}
                        onPress={handleCreateOrder}
                    >
                        <Text style={styles.createButtonText}>
                            {isCreating ? 'Creating...' : 'Create Order'}
                        </Text>
                    </Pressable>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}
export default CreateOrderScreen;

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#F2F2F7',
    },
    safeAreaBlack: {
        flex: 1,
        backgroundColor: '#030304',
    },
    flex: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: 24,
        paddingBottom: 24,
    },
    scrollContentBlack: {
        backgroundColor:'#030304',
        paddingHorizontal: 20,
        paddingTop: 24,
        paddingBottom: 24,
    },
    header: {
        marginBottom: 28,
    },
    backButton: {
        alignSelf: 'flex-start',
        paddingVertical: 8,
        paddingRight: 16,
        marginBottom: 16,
    },

    backButtonText: {
        color: '#007AFF',
        fontSize: 17,
        fontWeight: '400',
    },
    headerTitle: {
        fontSize: 30,
        fontWeight: '700',
        color: '#1C1C1E',
        letterSpacing: -0.5,
    },
    headerTitleBlack: {
        fontSize: 30,
        fontWeight: '700',
        color: '#ffffff',
        letterSpacing: -0.5,
    },
    subtitle: {
        marginTop: 6,
        fontSize: 15,
        color: '#8E8E93',
    },
    subtitleBlack: {
        marginTop: 6,
        fontSize: 15,
        color: '#8E8E93',
    },
    photoCard: {
        minHeight: 190,
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E5E5EA',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        marginBottom: 30,
    },
    photoRow: {
        flexDirection: 'row', width: '100%', justifyContent: 'space-evenly',
        gap: 8, marginTop: 12,
    },
    thumbnail: {flex: 1, maxWidth: 100, aspectRatio: 1},
    preview: {width: '100%', height: '100%', borderRadius: 10},
    remove: {
        position: 'absolute', top: 2, right: 2, width: 30, height: 30,
        alignItems: 'center', justifyContent: 'center',
        borderRadius: 15, backgroundColor: '#202020CC',
    },
    removeText: {color: '#FFFFFF', fontSize: 22},
    photoTitle: {
        paddingVertical: 12,
        fontSize: 17,
        fontWeight: '600',
        color: '#007AFF',
    },
    photoSubtitle: {
        marginTop: 6,
        fontSize: 13,
        color: '#8E8E93',
    },
    section: {
        gap: 12,
    },
    sectionTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: '#1C1C1E',
        marginBottom: 2,
    },
    sectionTitleBlack: {
        fontSize: 17,
        fontWeight: '600',
        color: '#ffffff',
        marginBottom: 2,
    },
    dropdownContainer: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#D1D1D6',
        paddingHorizontal: 14,
    },
    dropdown: {
        height: 54,
    },
    placeholder: {
        fontSize: 16,
        color: '#8E8E93',
    },
    selectedText: {
        fontSize: 16,
        color: '#1C1C1E',
    },
    itemText: {
        fontSize: 16,
        color: '#1C1C1E',
    },
    orContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginVertical: 8,
    },
    separator: {
        flex: 1,
        height: StyleSheet.hairlineWidth,
        backgroundColor: '#D1D1D6',
    },
    orText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#8E8E93',
    },
    descriptionInput: {
        minHeight: 110,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#D1D1D6',
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        color: '#1C1C1E',
    },
    footer: {
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 16,
        backgroundColor: '#F2F2F7',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: '#D1D1D6',
    },
    footerBlack: {
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 16,
        backgroundColor: '#030304',
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: '#030304',
    },
    createButton: {
        minHeight: 54,
        borderRadius: 14,
        backgroundColor: '#007AFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    createButtonPressed: {
        backgroundColor: '#0063D1',
        opacity: 0.85,
    },
    createButtonDisabled: {
        opacity: 0.55,
    },
    createButtonText: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: '600',
    },
});
