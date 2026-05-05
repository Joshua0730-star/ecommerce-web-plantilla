creo que vamos a tener que cambiar algo en nuestra infraestructura en cuanto a como manejamos los productos. porque quiero hacerte una aclaracion. actualmente nuestro sistema almacena en la DB productos. que pueden tener variaciones, tanto de colores y tallas. y creo que no hay una correlacion con el manejo de esto.

me explico: Si hay 10 unidades del producto "x" y ese producto tiene variaciones como 2 colores ("azul", "verde"). como sabe el sistema cuantas unidades de ese producto hay en la variacion "verde" o "azul"??. porque solo sabe que hay 10 unidades del producto "x" en total. pero no sabe cuantas hay de cada variacion.

Quiero que manejemos esto de manera adecuada ya que un mismo producto puede tener muchas variaciones como (varios colores) pero no deja de ser el mismo producto. y debe ser caapaz de reconocer cuando se agoto 1 variacion especifica de ese producto. mas no el producto como tal. entonces vamos a hacer esto de manera adecuada y robustecer el sistema.

Si tienes preguntas no dudes en hacermelo saber.
