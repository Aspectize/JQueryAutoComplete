/* Aspectize JQueryAutoComplete extension */

function isCurrentVersionGreaterOrEqualThan(current, v) {

    var cParts = current.split('.');
    var cLength = cParts.length;
    var vParts = v.split('.');
    var vLength = vParts.length;


    var cMaj = cLength > 0 ? +cParts[0] : 0;
    var cMin = cLength > 1 ? +cParts[1] : 0;
    var cBuild = cLength > 2 ? +cParts[2] : 0;

    var vMaj = vLength > 0 ? +vParts[0] : 0;
    var vMin = vLength > 1 ? +vParts[1] : 0;
    var vBuild = vLength > 2 ? +vParts[2] : 0;

    if (cMaj > vMaj) return true;
    if (cMaj < vMaj) return false;

    if (cMin > vMin) return true;
    if (cMin < vMin) return false;

    if (cBuild > vBuild) return true;
    if (cBuild < vBuild) return false;

    return true;
}

Aspectize.Extend("JQueryAutoComplete", {
    Properties: { Label: '', Value: null, MultiValue: false, MultiValueSeparator: ',', FillSelected: true, Custom: false, AppendTo: null, MinLength: 1, ToolTip: '', PlaceHolder: '', ZIndex: 1056, MaxHeight: 0 },
    Events: ['OnItemSelected', 'OnNeedData', 'OnLabelChanged'],
    Init: function (elem) {

        var first = true;
        var labelPropertyName = 'Label';
        var scrollEvent = 'scroll.aspAC' + new Date().getTime() + Math.floor(Math.random() * 100000);

        $(elem).autocomplete({

            focus: function () {

                // prevent value inserted on focus
                return false;
            }
        });


        function buildSeparatorSplit(s) {

            var rx = new RegExp(s + '\\s*');

            return function (v) { return v.split(rx); };
        }

        var split = buildSeparatorSplit(',');

        function extractLast(term) {
            return split(term).pop();
        }


        Aspectize.UiExtensions.AddMergedPropertyChangeObserver(elem, function (sender, arg) {

            var multiValue = Aspectize.UiExtensions.GetProperty(elem, 'MultiValue');
            var fillSelected = Aspectize.UiExtensions.GetProperty(elem, 'FillSelected');
            var custom = Aspectize.UiExtensions.GetProperty(elem, 'Custom');
            var zIndex = Aspectize.UiExtensions.GetProperty(elem, 'ZIndex');
            var maxHeight = Aspectize.UiExtensions.GetProperty(elem, 'MaxHeight');


            var reInit = first ? true : false;
            first = false;
            for (var p in arg) {

                switch (p) {

                    case 'ZIndex':
                    case 'MaxHeight':
                    case 'MultiValue':
                    case 'MinLength':
                    case 'Custom':
                    case 'FillSelected': reInit = true; break;

                    case labelPropertyName: $(sender).val(arg[p]); break;

                    case 'MultiValueSeparator':

                        split = buildSeparatorSplit(arg[p]);
                        break;
                    case 'ToolTip': elem.title = arg[p]; break;
                    case 'PlaceHolder': elem.placeholder = arg[p]; break;
                }
            }

            if (reInit) {

                var jqVersion = jQuery.fn.jquery;
                var attribute = "autocomplete";

                if (isCurrentVersionGreaterOrEqualThan(jQuery.ui.version, "1.9")) {
                    attribute = "uiAutocomplete";
                }

                var options = {
                    minLength: Aspectize.UiExtensions.GetProperty(elem, 'MinLength'),
                    position: { my: "left top", at: "left bottom", collision: "none" },
                    appendTo: Aspectize.UiExtensions.GetProperty(elem, 'AppendTo'),
                    delay: 300,
                    source: function (request, response) {

                        var termValue = multiValue ? extractLast(request.term) : request.term;

                        var data = Aspectize.UiExtensions.ExecuteBoundCommand(elem, 'OnNeedData', { term: termValue });

                        response(data);
                    },

                    open: function () {
                        var autocomplete = $(elem).data("ui-autocomplete");
                        var o = { zIndex: zIndex };
                        if (maxHeight > 0) {

                            o.maxHeight = maxHeight + "px";
                            o.overflowY = "auto";
                            o.overflowX = "hidden";
                        }
                        autocomplete.menu.element.css(o);

                        var input = $(elem);

                        function repositionMenu() {
                            var offset = input.offset();
                            var height = input.outerHeight();
                            autocomplete.menu.element.css({
                                top: (offset.top + height) + "px",
                                left: offset.left + "px"
                            });
                        }
                        // Initial position
                        repositionMenu();
                        // Reposition on scroll
                        //$(window).on("scroll.autocomplete", repositionMenu);
                        // Also handle scrolling in parent containers
                        //input.parents().on("scroll.autocomplete", repositionMenu);

                        $(window).off(scrollEvent).on(scrollEvent, repositionMenu);
                        input.parents().off(scrollEvent).on(scrollEvent, repositionMenu);
                    },
                    close: function () {
                        // Clean up scroll listeners
                        //$(window).off("scroll.autocomplete");
                        //$(elem).parents().off("scroll.autocomplete");
                        $(window).off(scrollEvent);
                        $(elem).parents().off(scrollEvent);
                    }
                };

                $(elem).off(".aspAC").on("blur.aspAC keyup.aspAC", function (e) {

                    if (e.type === 'keyup') {
                        if (e.keyCode === 13) {
                            $(elem).autocomplete('close');
                        } else return;
                    }

                    // blur or enter key (13)

                    var v = Aspectize.UiExtensions.GetProperty(elem, labelPropertyName);

                    if (elem.value !== v) {

                        if (custom || (!elem.value && fillSelected)) {

                            Aspectize.UiExtensions.ChangeProperty(elem, labelPropertyName, elem.value);
                            Aspectize.UiExtensions.ChangeProperty(elem, 'Value', null);
                            Aspectize.UiExtensions.Notify(elem, 'OnItemSelected', { IsCustom: true, Item: { label: elem.value, value: null } });

                            if (!fillSelected) elem.value = '';

                        } else {
                            elem.value = fillSelected ? v : '';
                        }
                    }

                });

                if (multiValue) {

                    options.select = function (event, ui) {

                        if (fillSelected) {
                            var currentValue = Aspectize.UiExtensions.GetProperty(elem, labelPropertyName);
                            var terms = split(currentValue);
                            // remove the current input
                            terms.pop();
                            terms.push(ui.item.label);

                            // add placeholder to get the comma-and-space at the end
                            terms.push("");
                            var s = Aspectize.UiExtensions.GetProperty(elem, 'MultiValueSeparator') + ' ';

                            var newValue = terms.join(s);
                            Aspectize.UiExtensions.ChangeProperty(elem, labelPropertyName, newValue);
                            $(elem).val(newValue);
                            //event.preventDefault();
                            event.stopPropagation();
                        }
                        Aspectize.UiExtensions.Notify(elem, 'OnItemSelected', { IsCustom: false, Item: ui.item });
                        return false;
                    };

                } else {

                    options.select = function (event, ui) {

                        Aspectize.UiExtensions.ChangeProperty(elem, labelPropertyName, ui.item.label);
                        Aspectize.UiExtensions.ChangeProperty(elem, 'Value', ui.item.value);

                        elem.value = fillSelected ? ui.item.label : '';

                        Aspectize.UiExtensions.Notify(elem, 'OnItemSelected', { IsCustom: false, Item: ui.item });
                        return false;
                    };
                }

                var ac = $(elem).autocomplete(options);
                if (options.minLength === 0) {
                    ac.on('click.aspAC', function () {

                        $(elem).autocomplete("search", "");
                    });
                }

                if (isCurrentVersionGreaterOrEqualThan(jQuery.ui.version, "1.13")) {

                    ac.data(attribute)._renderItem = function (ul, item) {
                        item.type = item.type || '';

                        //var linkValue = '<div class="ui-menu-item-wrapper ' + item.type + '">' + item.label + '</div>';

                        //if (item.title) {
                        //    linkValue = '<div class="ui-menu-item-wrapper ' + item.type + '" title="' + item.title + '">' + item.label + '</div>';
                        //}

                        var linkValue = $('<div class="ui-menu-item-wrapper"></div>').addClass(item.type || '').text(item.label);

                        if (item.title) linkValue.attr('title', item.title);

                        return $('<li class="ui-menu-item" role="presentation"></li>')
                            .data("item.autocomplete", item)
                            .append(linkValue)
                            .appendTo(ul);
                    };

                } else if (isCurrentVersionGreaterOrEqualThan(jQuery.ui.version, "1.9")) {

                    ac.data(attribute)._renderItem = function (ul, item) {
                        item.type = item.type || '';

                        //var linkValue = '<a class="' + item.type + '">' + item.label + '</a>';

                        //if (item.title) {
                        //    linkValue = '<a class="' + item.type + '" title="' + item.title + '">' + item.label + '</a>';
                        //}

                        var linkValue = $('<a></a>').addClass(item.type || '').text(item.label);

                        if (item.title) linkValue.attr('title', item.title);

                        return $('<li class="ui-menu-item" role="presentation"></li>')
                            .data("item.autocomplete", item)
                            .append(linkValue)
                            .appendTo(ul);
                    };
                }
            }
        });
    }
});



