import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export default function HomeScreen({ navigation }) {
    const menuItems = [
        {
            title: 'Criar Ordem',
            subtitle: 'Cadastro rapido de servico',
            route: 'CreateOrder',
            tone: 'blue',
        },
        {
            title: 'Consultar Ordem',
            subtitle: 'Busque por placa, visualize e edite',
            route: 'SearchOrders',
            tone: 'amber',
        },
        {
            title: 'Todas as Ordens',
            subtitle: 'Lista por modificacao/criacao',
            route: 'AllOrders',
            tone: 'green',
        },
    ];

    const getToneStyle = (tone) => {
        if (tone === 'amber') {
            return styles.menuCardAmber;
        }

        if (tone === 'green') {
            return styles.menuCardGreen;
        }

        return styles.menuCardBlue;
    };

    return (
        <View style={styles.container}>
            <View style={styles.hero}>
                <Text style={styles.heroOverline}>PAINEL</Text>
                <Text style={styles.title}>Oficina Pro</Text>
                <Text style={styles.subtitle}>Controle suas ordens em um fluxo simples e moderno.</Text>
            </View>

            <View style={styles.menuGrid}>
                {menuItems.map((item) => {
                    const cardTone = getToneStyle(item.tone);

                    return (
                        <TouchableOpacity
                            key={item.route}
                            style={[styles.menuCard, cardTone]}
                            onPress={() => navigation.navigate(item.route)}
                        >
                            <View style={styles.menuTextWrap}>
                                <Text style={styles.menuTitle}>{item.title}</Text>
                                <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                            </View>
                            <Text style={styles.menuArrow}>›</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#eaf1f8',
        padding: 18,
    },
    hero: {
        backgroundColor: '#0b2239',
        borderRadius: 22,
        paddingVertical: 24,
        paddingHorizontal: 18,
        marginBottom: 18,
    },
    heroOverline: {
        color: '#89b6e3',
        fontWeight: '700',
        fontSize: 11,
        letterSpacing: 1,
    },
    title: {
        color: '#ffffff',
        fontSize: 30,
        fontWeight: '800',
        marginTop: 4,
    },
    subtitle: {
        color: '#b9d1e8',
        marginTop: 8,
        fontSize: 14,
        lineHeight: 20,
    },
    menuGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        rowGap: 12,
    },
    menuCard: {
        width: '48.5%',
        minHeight: 128,
        borderRadius: 14,
        padding: 14,
        justifyContent: 'space-between',
        borderWidth: 1,
        shadowColor: '#0f172a',
        shadowOpacity: 0.08,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
    },
    menuCardBlue: {
        backgroundColor: '#eef5ff',
        borderColor: '#c8dffc',
    },
    menuCardAmber: {
        backgroundColor: '#fff7e8',
        borderColor: '#f6ddb1',
    },
    menuCardGreen: {
        backgroundColor: '#ecfdf3',
        borderColor: '#b7e9ca',
    },
    menuTextWrap: {
        marginTop: 2,
    },
    menuTitle: {
        color: '#10253b',
        fontWeight: '800',
        fontSize: 16,
    },
    menuSubtitle: {
        color: '#5d7085',
        marginTop: 4,
        fontSize: 13,
        lineHeight: 18,
    },
    menuArrow: {
        color: '#0b3a67',
        alignSelf: 'flex-end',
        fontSize: 22,
        fontWeight: '700',
    },
});
