export class Helper {
    static convertPriceToNumber(price: string): number {
        const cleaned = price.replace(/[^0-9.]/g, '')
        return parseFloat(cleaned)
    }

    static getProductDetails() {
        return {
            productName: 'MackBook',
            productQuantity: '1',
            totalPrice: '$602.00'
        }
    }

    static getLoginDetails() {
        return {
            email: 'thomas321@gmail.com',
            password: 'Thomas@123'
        }
    }
}